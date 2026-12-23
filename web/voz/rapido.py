"""VoxCPM2 em CPU: evita percorrer o cache inteiro a cada passo e desliga gradientes."""
import torch
torch.set_num_threads(4);torch.set_grad_enabled(False)
import voxcpm.modules.minicpm4.model as M
def step(self,h,position_emb,position_id,kv_cache):
    b,_=h.size();q=self.q_proj(h).view(b,1,self.num_heads,self.head_dim).transpose(1,2)
    k=self.k_proj(h).view(b,1,self.num_key_value_heads,self.head_dim).transpose(1,2);v=self.v_proj(h).view(b,1,self.num_key_value_heads,self.head_dim).transpose(1,2)
    if position_emb is not None:q,k=M.apply_rotary_pos_emb(q,k,*position_emb)
    p=int(position_id);K,V=kv_cache;K[:,:,p,:]=k[:,:,0];V[:,:,p,:]=v[:,:,0]
    o=torch.nn.functional.scaled_dot_product_attention(q.contiguous(),K[:,:,:p+1].contiguous(),V[:,:,:p+1].contiguous(),enable_gqa=True)
    return self.o_proj(o.transpose(1,2).contiguous().reshape(b,self.num_heads*self.head_dim))
A=[c for c in vars(M).values() if isinstance(c,type) and hasattr(c,'forward_step') and 'Attention' in c.__name__]
for c in A:c.forward_step=lambda self,hidden_states,position_emb,position_id,kv_cache:step(self,hidden_states,position_emb,position_id,kv_cache)
from voxcpm import VoxCPM
def carregar():
    m=VoxCPM.from_pretrained("openbmb/VoxCPM2",load_denoiser=False,optimize=False)
    for l in (m.tts_model.base_lm,m.tts_model.residual_lm): l.setup_cache(1,1024,'cpu',torch.bfloat16)
    return m
