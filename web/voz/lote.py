"""Geração em lote com voz de referência (mesma conta do modelo, vários textos por vez)."""
from rapido import *
import math
from einops import rearrange
def bstep(lm,x,pos):
    cs=None
    if lm.rope_emb is not None: cs=[z[:,None,None,:] for z in lm.rope_emb(pos)]
    h=x;p=int(pos.max())+1;B=x.size(0);ix=torch.arange(B)
    mask=(torch.arange(p)[None,:]<=pos[:,None])[:,None,None,:]
    for i,l in enumerate(lm.layers):
        a=l.self_attn;K,V=lm.bk[i];r=h;y=l.input_layernorm(h)
        q=a.q_proj(y).view(B,1,a.num_heads,a.head_dim).transpose(1,2);k=a.k_proj(y).view(B,1,a.num_key_value_heads,a.head_dim).transpose(1,2);v=a.v_proj(y).view(B,1,a.num_key_value_heads,a.head_dim).transpose(1,2)
        if cs is not None: q,k=M.apply_rotary_pos_emb(q,k,*cs)
        K[ix,:,pos]=k[:,:,0].to(K.dtype);V[ix,:,pos]=v[:,:,0].to(V.dtype)
        o=torch.nn.functional.scaled_dot_product_attention(q.to(K.dtype).contiguous(),K[:,:,:p].contiguous(),V[:,:,:p].contiguous(),attn_mask=mask,enable_gqa=True)
        y=a.o_proj(o.transpose(1,2).reshape(B,-1));s=l.scale_depth/math.sqrt(l.num_hidden_layers) if l.use_mup else 1.0
        h=r+y*s;h=h+l.mlp(l.post_attention_layernorm(h))*s
    return lm.norm(h)
def setkv(lm,kvs,B,L):
    lm.bk=[]
    for k,v in kvs:
        K=torch.zeros(B,k.size(1),L,k.size(3),dtype=k.dtype);V=K.clone();K[:,:,:k.size(2)]=k;V[:,:,:v.size(2)]=v;lm.bk.append((K,V))
def keep(lm,ix): lm.bk=[(K[ix],V[ix]) for K,V in lm.bk]
@torch.inference_mode()
def gerar(m,ref_feat,texts,steps=10,cfg=2.0,room=420):
    """devolve lista de ondas (48 kHz) na ordem dos textos; None se a fala não terminou no tempo esperado (o modelo às vezes se perde: repetir)"""
    s=m.tts_model;P,D=s.patch_size,s.audio_vae.latent_dim;dt=torch.bfloat16
    toks=[torch.cat([torch.LongTensor(s.text_tokenizer(t)),torch.tensor([s.audio_start_token])]) for t in texts];B=len(texts)
    rt,rf,rtm,ram=s._make_ref_prefix(ref_feat,'cpu') if ref_feat is not None else (torch.zeros(0,dtype=torch.int32),torch.zeros(0,P,D),torch.zeros(0,dtype=torch.int32),torch.zeros(0,dtype=torch.int32))
    R=len(rt);lens=torch.tensor([R+len(t) for t in toks]);T=int(lens.max())
    tk=torch.zeros(B,T,dtype=torch.long);tm=torch.zeros(B,T,dtype=torch.int32);am=tm.clone();ft=torch.zeros(B,T,P,D)
    for i,t in enumerate(toks): tk[i,:R]=rt;tk[i,R:R+len(t)]=t;tm[i,:R]=rtm;tm[i,R:R+len(t)]=1;am[i,:R]=ram;ft[i,:R]=rf
    ft=ft.to(dt);fe=s.enc_to_lm_proj(s.feat_encoder(ft));sc=s.config.lm_config.scale_emb if s.config.lm_config.use_mup else 1.0
    e=tm[...,None]*(s.base_lm.embed_tokens(tk)*sc)+am[...,None]*fe
    o,kv=s.base_lm(inputs_embeds=e,is_causal=True);setkv(s.base_lm,kv,B,T+room)
    o=s.fsq_layer(o)*am[...,None]+o*tm[...,None];b=torch.arange(B);h=o[b,lens-1]
    r,kv=s.residual_lm(inputs_embeds=s.fusion_concat_proj(torch.cat((o,am[...,None]*fe),-1)),is_causal=True);setkv(s.residual_lm,kv,B,T+room);rh=r[b,lens-1]
    cond=ft[b,lens-1];pos=lens.clone();out=[[] for _ in texts];ids=list(range(B));mx=[min(int(len(t)/13*6.25*1.8+14),room-1) for t in texts];res=[None]*B;i=0
    while ids:  # 6,25 passos = 1 s de fala
        mu=torch.cat((s.lm_to_dit_proj(h),s.res_to_dit_proj(rh)),-1)
        f=s.feat_decoder(mu=mu,patch_size=P,cond=cond.transpose(1,2).contiguous(),n_timesteps=steps,cfg_value=cfg).transpose(1,2)
        stop=s.stop_head(s.stop_actn(s.stop_proj(h))).argmax(-1).tolist();c=s.enc_to_lm_proj(s.feat_encoder(f[:,None]))[:,0]
        kp=[]
        for j,k in enumerate(ids):
            out[k].append(f[j].float())
            if i>2 and stop[j]==1: res[k]=torch.stack(out[k])
            elif i<mx[k]-1: kp.append(j)
        if not kp: break
        if len(kp)<len(ids):
            ix=torch.tensor(kp);ids=[ids[j] for j in kp];c=c[ix];f=f[ix];pos=pos[ix];keep(s.base_lm,ix);keep(s.residual_lm,ix)
        h=s.fsq_layer(bstep(s.base_lm,c,pos));rh=bstep(s.residual_lm,s.fusion_concat_proj(torch.cat((h,c),-1)),pos);pos=pos+1;cond=f;i+=1
    return [None if x is None else s.audio_vae.decode(rearrange(x[None],"b t p d -> b d (t p)")).flatten().numpy() for x in res]
