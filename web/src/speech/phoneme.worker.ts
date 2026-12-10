/// <reference lib="webworker" />
import { phonemeEngine } from "./phoneme-engine";

phonemeEngine(self as unknown as Parameters<typeof phonemeEngine>[0], () => import("@huggingface/transformers"));
