"""GitHub-da çatışmayan interfeys lüğətlərini hazırla. İstifadəçi mətnləri oxunmur."""
import json, time, os, re, sys
from pathlib import Path
root=Path('assets/i18n')
read=lambda p:json.loads(p.read_text(encoding='utf8'))
langs=json.JSONDecoder().raw_decode((root/'core.js').read_text().split('const languages = ')[1])[0]
en=read(root/'en.json')
def valid(d):
    return isinstance(d,dict) and d.keys()==en.keys() and all(isinstance(t,str) and t.strip() and not re.search(r'<[^>]+>',t) for t in d.values())
def save(code,d):
    p=root/(code+'.json')
    tmp=p.with_suffix('.tmp')
    tmp.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
    tmp.replace(p)
def publish():
    ready=[c for c in langs if (root/(c+'.json')).is_file() and valid(read(root/(c+'.json')))]
    save('published',ready)
    print(len(ready),'/',len(langs),flush=True)
    return ready
if __name__=='__main__':
    done=publish()
    if '--check' in sys.argv or len(done)==len(langs):sys.exit()
    import ctranslate2 as ct
    from huggingface_hub import snapshot_download
    from transformers import AutoTokenizer
    from opencc import OpenCC
    path=snapshot_download('olob0/madlad400-3b-mt-ct2-int8_float16',allow_patterns=['*.json','*.model','model.bin','*.txt'])
    tok=AutoTokenizer.from_pretrained(path,trust_remote_code=False)
    model=ct.Translator(path,device='cpu',compute_type='int8',intra_threads=min(os.cpu_count() or 2,4))
    aliases={'zh-Hans':'zh','zh-Hant':'zh','tl':'fil','no':'nb','he':'iw','id':'in','ku':'ku'}
    vocab=tok.get_vocab()
    convert=OpenCC('s2t')
    fixed={'VelozaGo','VIP','WhatsApp','Google','Instagram','Facebook','YouTube','TikTok','Telegram','USD','AZN','EUR'}
    lines=sorted(set(en.values())-fixed,key=len)
    deadline=time.monotonic()+17400
    for code in dict.fromkeys(['ko','fr','de','es','it','fa','uk','pt','zh-Hans','zh-Hant','ja',*langs]):
        if code in done: continue
        if time.monotonic()>deadline:break
        print(code,flush=True)
        try:
            if code=='zh-Hant' and (root/'zh-Hans.json').exists():
                d={k:convert.convert(v) for k,v in read(root/'zh-Hans.json').items()}
            else:
                targets=[code,aliases.get(code,code)]
                tag=next(('<2'+c+'>' for c in targets if any(x in vocab for x in ('<2'+c+'>','▁<2'+c+'>'))),None)
                if not tag:
                    tag='<2'+code+'>'
                    if code.startswith('zh-'):tag='<2zh>'
                    if tok.unk_token_id in tok(tag).input_ids:raise ValueError('Naməlum dil kodu')
                result={w:w for w in fixed}
                for i in range(0,len(lines),24):
                    batch=lines[i:i+24]
                    tokens=[tok.convert_ids_to_tokens(ids) for ids in tok([tag+' '+x for x in batch]).input_ids]
                    out=model.translate_batch(tokens,beam_size=1,max_decoding_length=192,repetition_penalty=1.08)
                    for x,r in zip(batch,out):
                        v=tok.decode(tok.convert_tokens_to_ids(r.hypotheses[0]),skip_special_tokens=True).strip()
                        if not v or len(r.hypotheses[0])>=192:raise ValueError('Natamam mətn '+str(i))
                        result[x]=v
                d={k:result[v] for k,v in en.items()}
            if not valid(d) or sum(d[k]!=en[k] for k in en)<len(en)//3:raise ValueError('Lüğət yoxlamadan keçmədi')
            save(code,d)
            done=publish()
        except Exception as exc:print('::warning::',code,str(exc)[:180],flush=True)
    if len(done)!=len(langs):print('::warning::Hazırlanmayan dillər',sorted(set(langs)-set(done)))
