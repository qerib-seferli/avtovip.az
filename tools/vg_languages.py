"""GitHub-da çatışmayan interfeys lüğətlərini hazırla. İstifadəçi mətnləri oxunmur."""
import json, time, os, re, sys
from pathlib import Path
root=Path('assets/i18n')
read=lambda p:json.loads(p.read_text(encoding='utf8'))
langs=json.JSONDecoder().raw_decode((root/'core.js').read_text().split('const languages = ')[1])[0]
new=['zh-Hans', 'zh-Hant', 'ja', 'hi', 'mr', 'te', 'pa', 'jv', 'bal', 'prs', 'yo', 'am', 'wo', 'mg']
active=set(['en', 'es', 'fr', 'ar', 'pt', 'ru', 'de', 'it', 'nl', 'uk', 'be', 'pl', 'ro', 'el', 'cs', 'sk', 'hu', 'bg', 'sr', 'hr', 'bs', 'sl', 'mk', 'sq', 'lt', 'lv', 'et', 'sv', 'no', 'fi', 'da', 'is', 'ga', 'cy', 'ca', 'eu', 'gl', 'mt', 'lb', 'tt', 'az', 'tr', 'ka', 'kk', 'uz', 'tk', 'ky', 'tg', 'mn', 'fa', 'ps', 'he', 'ku', 'ur', 'bn', 'ta', 'gu', 'kn', 'as', 'sd', 'ne', 'si', 'ko', 'vi', 'id', 'ms', 'th', 'tl', 'my', 'km', 'lo', 'sw', 'so', 'ig', 'ha', 'zu', 'xh', 'af', 'sm', 'mi', 'fj', 'ht']+new)
langs={k:v for k,v in langs.items() if k in active}
en=read(root/'en.json')
base=675
# Əsas düymələri qısa və sabit saxla.
nav=['Əsas','Kəşfet','Mesajlar','Profil','Axtar','Dil','Seçin','Hamısı','Yadda saxla','Ləğv et']
labels={
    'zh-Hans':'首页|探索|消息|个人资料|搜索|语言|请选择|全部|保存|取消',
    'zh-Hant':'首頁|探索|訊息|個人資料|搜尋|語言|請選擇|全部|儲存|取消',
    'ja':'ホーム|見つける|メッセージ|プロフィール|検索|言語|選択|すべて|保存|キャンセル',
    'hi':'होम|खोजें|संदेश|प्रोफ़ाइल|खोजें|भाषा|चुनें|सभी|सहेजें|रद्द करें',
    'mr':'मुख्यपृष्ठ|एक्सप्लोर करा|संदेश|प्रोफाइल|शोधा|भाषा|निवडा|सर्व|जतन करा|रद्द करा',
    'te':'హోమ్|అన్వేషించండి|సందేశాలు|ప్రొఫైల్|వెతకండి|భాష|ఎంచుకోండి|అన్నీ|సేవ్ చేయండి|రద్దు చేయండి',
    'pa':'ਮੁੱਖ ਪੰਨਾ|ਪੜਚੋਲ ਕਰੋ|ਸੁਨੇਹੇ|ਪ੍ਰੋਫ਼ਾਈਲ|ਖੋਜੋ|ਭਾਸ਼ਾ|ਚੁਣੋ|ਸਾਰੇ|ਸੰਭਾਲੋ|ਰੱਦ ਕਰੋ',
    'jv':'Ngarep|Jelajah|Pesen|Profil|Goleki|Basa|Pilih|Kabeh|Simpen|Batal',
    'prs':'خانه|کاوش|پیام‌ها|پروفایل|جستجو|زبان|انتخاب کنید|همه|ذخیره|لغو',
    'yo':'Ilé|Ṣàwárí|Àwọn ìfiránṣẹ́|Púrófáìlì|Wá|Èdè|Yàn|Gbogbo|Fi pamọ́|Fagilé',
    'am':'መነሻ|ያስሱ|መልዕክቶች|መገለጫ|ፈልግ|ቋንቋ|ይምረጡ|ሁሉም|አስቀምጥ|ይቅር',
    'wo':'Kër|Gëstu|Bataaxal yi|Profil|Seet|Làkk|Tànn|Yépp|Denc|Neenal',
    'mg':'Fandraisana|Hijery|Hafatra|Mombamomba|Hikaroka|Fiteny|Safidio|Rehetra|Tehirizo|Aoka ihany'
}
def data(c):
    p=root/(c+'.json')
    return read(p) if p.is_file() else {}
def good(t):
    return isinstance(t,str) and bool(t.strip()) and not re.search(r'<[^>]+>',t) and len(t)<1200

def valid(d):
    return isinstance(d,dict) and d.keys()==en.keys() and all(isinstance(t,str) and t.strip() and not re.search(r'<[^>]+>',t) for t in d.values())
def save(code,d):
    p=root/(code+'.json')
    tmp=p.with_suffix('.tmp')
    tmp.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
    tmp.replace(p)
def publish():
    ready=[]
    for c in langs:
        d=data(c)
        if valid(d) or (c not in new and all(good(d.get(k)) for k in list(en)[:base])):
            ready.append(c)
    save('published',ready)
    print(len(ready),'/',len(langs),flush=True)
    return ready
if __name__=='__main__':
    publish()
    done=[c for c in langs if valid(data(c))]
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
    scripts={'zh-Hans':'[一-鿿]','zh-Hant':'[一-鿿]','ja':'[ぁ-ヿ一-鿿]','hi':'[ऀ-ॿ]','mr':'[ऀ-ॿ]','pa':'[਀-੿]','te':'[ఀ-౿]','am':'[ሀ-፿]','prs':'[؀-ۿ]','bal':'[؀-ۿ]'}
    deadline=time.monotonic()+17400
    for code in dict.fromkeys([*new,'ar','ru','tr','ka','de','fr','es',*langs]):
        if code in done: continue
        if time.monotonic()>deadline:break
        print(code,flush=True)
        try:
            current=data(code)
            missing={k:v for k,v in en.items() if not good(current.get(k))}
            lines=sorted(set(missing.values())-fixed,key=len)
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
                    if time.monotonic()>deadline:raise TimeoutError(code)
                    batch=lines[i:i+24]
                    tokens=[tok.convert_ids_to_tokens(ids) for ids in tok([tag+' '+x for x in batch]).input_ids]
                    out=model.translate_batch(tokens,beam_size=1,max_decoding_length=192,repetition_penalty=1.08)
                    for x,r in zip(batch,out):
                        v=tok.decode(tok.convert_tokens_to_ids(r.hypotheses[0]),skip_special_tokens=True).strip()
                        if not good(v) or len(r.hypotheses[0])>=192:
                            retry=model.translate_batch([tokens[batch.index(x)]],beam_size=3,max_decoding_length=256,repetition_penalty=1.2)[0]
                            v=tok.decode(tok.convert_tokens_to_ids(retry.hypotheses[0]),skip_special_tokens=True).strip()
                            if not good(v) or len(retry.hypotheses[0])>=256:
                                print('::warning::',code,'Ehtiyat mətn',x[:60])
                                v=x
                        result[x]=v
                d={k:result[v] if k in missing else current[k] for k,v in en.items()}
            if code in labels:
                d.update(zip(nav,labels[code].split('|'),strict=True))
            if not valid(d) or sum(d[k]!=en[k] for k in en)<len(en)//3:raise ValueError('Lüğət yoxlamadan keçmədi')
            if code in scripts and sum(bool(re.search(scripts[code],v)) for v in d.values())<len(en)//3:
                raise ValueError('Yazı sistemi uyğun deyil')
            save(code,d)
            done.append(code)
            publish()
        except Exception as exc:print('::warning::',code,str(exc)[:180],flush=True)
    if len(done)!=len(langs):print('::warning::Hazırlanmayan dillər',sorted(set(langs)-set(done)))
