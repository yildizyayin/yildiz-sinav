import { Fragment,useEffect,useRef,useState } from 'react';
import { Bell,BellOff,CheckCheck,LayoutGrid,Mic,MoreVertical,Palette,Send,SlidersHorizontal,Smartphone,Square,ThumbsDown,ThumbsUp,Trash2,Volume2 } from 'lucide-react';
import { NibiruInstallGuide,NIBIRU_INSTALL_EVENT } from '../components/NibiruInstallGuide';
import { NibiruCards,type NibiruCard } from '../components/NibiruCards';
import { NibiruIntro,NibiruNotifyPrefs,NIBIRU_THEMES,readTheme,saveTheme,pushState,enablePush,disablePush } from '../components/NibiruExtras';
import { Link } from 'react-router-dom';
import { PasskeyAccess } from '../components/PasskeyAccess';
import '../nibiru-direct.css';
import { api } from '../api';
import { useAuth } from '../auth';
import { NibiruMark,type NibiruVisualState } from '../components/NibiruMark';
import { chooseVoice, createDeviceSpeech, readVoicePreference, saveVoicePreference, turkishVoiceOptions, withoutPersonalWords, type DeviceVoiceOption, type DeviceVoicePreference } from '../lib/device-speech';
import { NibiruVoiceSettings } from '../components/NibiruVoiceSettings';
import { CoachPlanCard } from '../components/CoachPlanCard';
import { clipEmbed } from '../lib/physicalLink';
import './nibiru-chat.css';
import './nibiru-app.css';

type Action={type:string;label:string;to?:string;url?:string;title?:string;start?:number;end?:number|null};
type Message={role:'user'|'assistant';text:string;specialist?:string;coachPlan?:any;suggestions?:string[];actions?:Action[];fresh?:boolean;at?:number;id?:string;cards?:NibiruCard[];feedback?:number|null;origin?:string};

const suggestions:Record<string,string[]>={
 PARENT:['Öğrencim nasıl?','Son sınav ne oldu?','Hangi konuda zorlanıyor?','Bugün ne çalışalım?'],
 TEACHER:['Sınıfım nasıl?','Hangi kazanımlarda zorlanılıyor?','Bugün neye öncelik verelim?','Son sınavı özetle'],
 GUIDANCE_TEACHER:['Öğrencilerim nasıl?','Hangi kazanımlarda zorlanılıyor?','Bugün neye öncelik verelim?','Sınıf gelişimini özetle'],
 INSTITUTION_MANAGER:['Kurumum nasıl?','Bugün ne oldu?','Bekleyen optikler var mı?','Son sınavları özetle'],
 STUDENT:['Bugün ne çalışayım?','Zorlandığım kazanımlar hangileri?','Bu soruyu neden yanlış yaptım?','Gelişimim nasıl?'],
 SUPER_ADMIN:['Platformun durumu nasıl?','Bugün ne oldu?','Aktif kurumları özetle','Nibiru neler yapabilir?'],
};

function greeting(role?:string,name?:string|null){
 const first=String(name||'').trim().split(/\s+/)[0];const hour=new Date().getHours();const hello=hour<11?'Günaydın':hour<18?'Merhaba':'İyi akşamlar';
 if(role==='STUDENT')return `${hello}! Ben Nibiru. Sınavların, zorlandığın konular, çalışma planın ya da merak ettiğin bir konu… Ne sormak istersen buradayım.`;
 if(role==='PARENT')return `${hello}${first?` ${first}`:''} 👋 Ben Nibiru. Çocuğunuzun sınav sonuçlarını, zorlandığı konuları ve evde nasıl destek olabileceğinizi bana sorabilirsiniz.`;
 return `${hello}${first?` ${first}`:''}, ben Nibiru. Sınıflarınız, sınavlar ve kazanımlar hakkında doğrulanmış verilerle yardımcı olurum.`;
}

function dayLabel(at?:number){const d=new Date(at||Date.now());const today=new Date();const y=new Date();y.setDate(today.getDate()-1);
 if(d.toDateString()===today.toDateString())return 'Bugün';if(d.toDateString()===y.toDateString())return 'Dün';
 return d.toLocaleDateString('tr-TR',{day:'numeric',month:'long',...(d.getFullYear()!==today.getFullYear()?{year:'numeric'}:{})});}

async function responseError(response:Response,fallback:string){
 try{const payload:any=await response.json();return payload?.error?.message||fallback}catch{return fallback}
}

export function Nibiru(){
 const{user}=useAuth();
 const[students,setStudents]=useState<any[]>([]);const[selectedStudentId,setSelectedStudentId]=useState('');
 // owner (10 Nov 2026): a student's quick questions follow their grade and their own weakest outcome
 const[studentPrompts,setStudentPrompts]=useState<string[]|null>(null);
 useEffect(()=>{if(user?.role!=='STUDENT')return;api<any>('/api/student-standard/profile').then(r=>setStudentPrompts(Array.isArray(r.nibiruPrompts)&&r.nibiruPrompts.length?r.nibiruPrompts:null)).catch(()=>setStudentPrompts(null))},[user?.id,user?.role]);
 useEffect(()=>{api<any>('/api/nibiru/identity').then(r=>{setStudents(r.students||[]);if(r.students?.length)setSelectedStudentId((cur:string)=>cur||r.students[0].id)}).catch(()=>setStudents([]))},[user?.id]);
 // owner, 24 Nov 2026: the conversation is kept like WhatsApp — it comes back when Nibiru opens (per child for parents)
 const[historyFor,setHistoryFor]=useState<string|null>(null);
 useEffect(()=>{if(!user)return;if(user.role==='PARENT'&&!selectedStudentId)return;const key=selectedStudentId||'-';let live=true;
  api<any>(`/api/nibiru/history${selectedStudentId?`?studentId=${encodeURIComponent(selectedStudentId)}`:''}`).then(r=>{if(!live)return;jumpRef.current=true;const list:Message[]=(r.messages||[]).map((m:any)=>({...m,fresh:false}));setMessages(list.length?list:[{role:'assistant',text:greeting(user.role,user.display_name),specialist:'Nibiru Core',at:Date.now()}]);setHistoryFor(key)}).catch(()=>setHistoryFor(key));
  try{(navigator as any).clearAppBadge?.()}catch{/* not supported */}
  return()=>{live=false}},[user?.id,selectedStudentId]);
 const rate=async(m:Message,value:number)=>{if(!m.id)return;const next=m.feedback===value?0:value;setMessages(x=>x.map(y=>y.id===m.id?{...y,feedback:next||null}:y));try{await api('/api/nibiru/feedback',{method:'POST',body:JSON.stringify({messageId:m.id,value:next})})}catch{/* the rating is a convenience */}};
 const[messages,setMessages]=useState<Message[]>(()=>[{role:'assistant',text:greeting(user?.role,user?.display_name),specialist:'Nibiru Core',at:Date.now()}]);
 const[text,setText]=useState('');const[busy,setBusy]=useState(false);const[error,setError]=useState('');const[recording,setRecording]=useState(false);const[voiceBusy,setVoiceBusy]=useState(false);const[playing,setPlaying]=useState<number|null>(null);const[voiceStatus,setVoiceStatus]=useState<any>(null);const[capabilityLab,setCapabilityLab]=useState<any>(null);const[labStudentId,setLabStudentId]=useState('');const endRef=useRef<HTMLDivElement|null>(null);const jumpRef=useRef(true);const[confirmId,setConfirmId]=useState<string|null>(null);const[clearAsk,setClearAsk]=useState(false);
 const[deviceVoiceReady,setDeviceVoiceReady]=useState(false);const[deviceVoices,setDeviceVoices]=useState<DeviceVoiceOption[]>([]);const[voicePref,setVoicePref]=useState<DeviceVoicePreference>(()=>readVoicePreference());const voicePrefRef=useRef(voicePref);voicePrefRef.current=voicePref;const[voiceSettingsOpen,setVoiceSettingsOpen]=useState(false);const[voiceStatusLoaded,setVoiceStatusLoaded]=useState(false);const deviceSpeechRef=useRef<ReturnType<typeof createDeviceSpeech>|null>(null);const audioUrlRef=useRef<string|null>(null);const mountedRef=useRef(true);
 const recorderRef=useRef<MediaRecorder|null>(null);const chunksRef=useRef<BlobPart[]>([]);const streamRef=useRef<MediaStream|null>(null);const timerRef=useRef<number|null>(null);const audioRef=useRef<HTMLAudioElement|null>(null);
 // owner, 30 Nov 2026: "açınca en baştan aşağı iniyor, kaldığı yerden devam etsin" — an opened conversation starts at its
 // last message at once; only new messages slide in
 useEffect(()=>{const end=endRef.current;if(!end)return;if(jumpRef.current){end.scrollIntoView({behavior:'instant' as ScrollBehavior,block:'end'});if(messages.length>1)jumpRef.current=false;return}if(messages.length>1||busy)end.scrollIntoView({behavior:'smooth',block:'end'})},[messages,busy]);
 useEffect(()=>{mountedRef.current=true;api<any>('/api/nibiru/voice/status').then(setVoiceStatus).catch(()=>setVoiceStatus(null)).finally(()=>setVoiceStatusLoaded(true));return()=>{mountedRef.current=false;deviceSpeechRef.current?.cancel();if(audioUrlRef.current)URL.revokeObjectURL(audioUrlRef.current);if(timerRef.current)window.clearTimeout(timerRef.current);if(recorderRef.current){recorderRef.current.onstop=null;recorderRef.current.ondataavailable=null;if(recorderRef.current.state==='recording')recorderRef.current.stop();}streamRef.current?.getTracks().forEach(t=>t.stop());if(audioRef.current){audioRef.current.onended=null;audioRef.current.onerror=null;audioRef.current.pause();}}},[]);
 useEffect(()=>{if(!window.speechSynthesis||typeof SpeechSynthesisUtterance==='undefined')return;const synth=window.speechSynthesis;const update=()=>{const all=synth.getVoices();setDeviceVoices(turkishVoiceOptions(all));setDeviceVoiceReady(Boolean(chooseVoice(all,voicePrefRef.current)))};deviceSpeechRef.current=createDeviceSpeech(synth,SpeechSynthesisUtterance);update();synth.addEventListener('voiceschanged',update);return()=>{synth.removeEventListener('voiceschanged',update);deviceSpeechRef.current?.cancel();deviceSpeechRef.current=null}},[]);
 useEffect(()=>{if(user?.role!=='SUPER_ADMIN')return;api<any>('/api/nibiru/lab').then(result=>{setCapabilityLab(result);if(result?.students?.[0]?.id)setLabStudentId((current:string)=>current||result.students[0].id)}).catch(()=>setCapabilityLab(null))},[user?.role]);
 const ask=async(value?:string)=>{const q=(value??text).trim();if(!q||busy)return;if(user?.role==='PARENT'&&students.length>1&&!selectedStudentId){setError('Önce hakkında konuşacağınız öğrenciyi seçin.');return;}setMessages(x=>[...x,{role:'user',text:q,at:Date.now()}]);setText('');setBusy(true);setError('');try{const r=await api<any>('/api/nibiru/chat',{method:'POST',body:JSON.stringify({message:q,studentId:selectedStudentId||undefined,labStudentId:user?.role==='SUPER_ADMIN'?labStudentId||undefined:undefined})});setMessages(x=>[...x.map((mm,ii)=>ii===x.length-1&&mm.role==='user'&&!mm.id&&r.userMessageId?{...mm,id:r.userMessageId}:mm),{role:'assistant',text:r.answer,specialist:r.orchestration?.label,coachPlan:r.coachPlan?.available&&r.intent==='TODAY_PLAN'?r.coachPlan:undefined,suggestions:Array.isArray(r.suggestions)?r.suggestions:undefined,actions:Array.isArray(r.actions)?r.actions:undefined,fresh:true,at:Date.now(),id:r.messageId,cards:Array.isArray(r.cards)?r.cards:undefined}])}catch(e:any){setError(e.message||'Nibiru şu anda yanıt veremedi.')}finally{setBusy(false)}};
 const stopRecording=()=>{if(timerRef.current){window.clearTimeout(timerRef.current);timerRef.current=null}if(recorderRef.current?.state==='recording')recorderRef.current.stop()};
 const startRecording=async()=>{
  if(recording){stopRecording();return}setError('');
  if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==='undefined'){setError('Bu tarayıcı mikrofonla konuşmayı desteklemiyor.');return}
  try{
   const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});streamRef.current=stream;chunksRef.current=[];
   const recorder=new MediaRecorder(stream);recorderRef.current=recorder;
   recorder.ondataavailable=e=>{if(e.data.size)chunksRef.current.push(e.data)};
   recorder.onstop=async()=>{setRecording(false);stream.getTracks().forEach(t=>t.stop());streamRef.current=null;const blob=new Blob(chunksRef.current,{type:recorder.mimeType||'audio/webm'});chunksRef.current=[];if(!blob.size)return;setVoiceBusy(true);try{const response=await fetch('/api/nibiru/voice/transcribe',{method:'POST',credentials:'include',headers:{'content-type':blob.type||'application/octet-stream'},body:blob});if(!response.ok)throw new Error(await responseError(response,'Sesiniz yazıya dönüştürülemedi.'));const payload:any=await response.json();setText(payload.text||'')}catch(e:any){setError(e.message||'Sesiniz yazıya dönüştürülemedi.')}finally{setVoiceBusy(false)}};
   recorder.start(250);setRecording(true);timerRef.current=window.setTimeout(()=>stopRecording(),45_000);
  }catch{setError('Mikrofon erişimi açılamadı. Tarayıcı mikrofon iznini kontrol edin.')}
 };
 // D-S049: words an online voice must not receive (the user's and the students' names)
 const personalWords=[...String(user?.display_name||'').split(/\s+/),...students.flatMap((s:any)=>String(s.name||'').split(/\s+/))].filter(Boolean);
 const saveVoice=(p:DeviceVoicePreference)=>{saveVoicePreference(p);setVoicePref(p);if(window.speechSynthesis)setDeviceVoiceReady(Boolean(chooseVoice(window.speechSynthesis.getVoices(),p)));setVoiceSettingsOpen(false)};
 const previewVoice=(p:DeviceVoicePreference,sample:string)=>{setError('');deviceSpeechRef.current?.cancel();setPlaying(null);const ok=deviceSpeechRef.current?.speak(sample,()=>undefined,msg=>setError(msg),{...p,personalWords});if(!ok)setError('Bu ses bu cihazda çalınamadı.')};
 const speakMessage=async(message:string,index:number)=>{
  if(voiceBusy)return;setError('');if(audioRef.current){audioRef.current.onended=null;audioRef.current.onerror=null;audioRef.current.pause();}if(audioUrlRef.current){URL.revokeObjectURL(audioUrlRef.current);audioUrlRef.current=null}deviceSpeechRef.current?.cancel();if(playing===index){setPlaying(null);return;}setPlaying(index);
  const deviceSpeak=()=>{const started=deviceSpeechRef.current?.speak(message,()=>setPlaying(null),msg=>{setPlaying(null);setError(msg)},{...voicePref,personalWords});if(!started){setPlaying(null);setError('Bu cihazda yerel Türkçe ses bulunamadı. Cihazın Türkçe ses paketini yükleyebilir veya yazılı yanıtı kullanabilirsiniz.');}};
  if(!voiceStatus?.providers?.standardReady){deviceSpeak();return;}
  setVoiceBusy(true);
  try{const response=await fetch('/api/nibiru/voice/speak',{method:'POST',credentials:'include',headers:{'content-type':'application/json'},body:JSON.stringify({text:withoutPersonalWords(message,personalWords),mode:'STANDARD'})});if(!response.ok){if(response.status!==401&&mountedRef.current){setVoiceBusy(false);deviceSpeak();return;}throw new Error(await responseError(response,'Nibiru sesi oluşturulamadı.'));}const blob=await response.blob();if(!mountedRef.current)return;const url=URL.createObjectURL(blob),audio=new Audio(url);audioRef.current=audio;audioUrlRef.current=url;audio.onended=()=>{URL.revokeObjectURL(url);audioUrlRef.current=null;setPlaying(null)};audio.onerror=()=>{URL.revokeObjectURL(url);audioUrlRef.current=null;setPlaying(null);setError('Ses oynatılamadı.')};await audio.play()}catch(e:any){if(audioUrlRef.current){URL.revokeObjectURL(audioUrlRef.current);audioUrlRef.current=null;}if(mountedRef.current){setPlaying(null);setError(e.message||'Nibiru sesi oluşturulamadı.')}}finally{if(mountedRef.current)setVoiceBusy(false)}
 };
 const items: string[]=user?.role==='SUPER_ADMIN'&&capabilityLab?.enabled?(capabilityLab.prompts||suggestions.SUPER_ADMIN):(user?.role==='STUDENT'&&studentPrompts?studentPrompts:(suggestions[user?.role||'PARENT']||suggestions.PARENT)),sttConfigured=Boolean(voiceStatus?.providers?.stt?.configured),ttsReady=Boolean(voiceStatus?.providers?.standardReady);
 const visualState:NibiruVisualState=recording?'listening':busy?'thinking':playing!==null?'speaking':voiceBusy?'active':'idle';
 // 13 Nov 2026 (owner: "ChatGPT/Claude hissi"): a clean conversation — the newest answer types itself out, light
 // formatting (bold, lists), follow-up chips, and real actions (video segment plays right here, links open the page).
 const[typed,setTyped]=useState<{index:number;len:number}|null>(null);const[video,setVideo]=useState<Action|null>(null);
 useEffect(()=>{const i=messages.length-1;const m=messages[i];if(!m||m.role!=='assistant'||!m.fresh){setTyped(null);return}let len=0;setTyped({index:i,len:0});const step=Math.max(2,Math.round(m.text.length/90));const id=window.setInterval(()=>{len+=step;if(len>=m.text.length){window.clearInterval(id);setTyped(null)}else setTyped({index:i,len})},16);return()=>window.clearInterval(id)},[messages]);
 const rich=(t:string)=>{const inline=(x:string)=>x.split(/(\*\*[^*]+\*\*)/g).map((part,pi)=>/^\*\*[^*]+\*\*$/.test(part)?<strong key={pi}>{part.slice(2,-2)}</strong>:<span key={pi}>{part}</span>);const out:any[]=[];let list:string[]=[],para:string[]=[];const flush=()=>{if(para.length){const lines=para;out.push(<p key={out.length}>{lines.map((l,li)=><span key={li}>{li>0&&<br/>}{inline(l)}</span>)}</p>);para=[]}if(list.length){const items=list;out.push(<ul key={out.length}>{items.map((l,li)=><li key={li}>{inline(l)}</li>)}</ul>);list=[]}};for(const line of t.split('\n')){if(!line.trim()){flush();continue}const m=line.match(/^\s*(?:[-•*]|\d+[.)])\s+(.*)$/);if(m){if(para.length){const keep=list;list=[];flush();list=keep}list.push(m[1])}else{if(list.length)flush();para.push(line)}}flush();return out};
 // owner, 30 Nov 2026: "WhatsApp gibi silsin" — one message or the whole conversation; Nibiru forgets it too
 const historyQuery=selectedStudentId?`?studentId=${encodeURIComponent(selectedStudentId)}`:'';
 const removeMessage=async(id:string)=>{setConfirmId(null);try{await api(`/api/nibiru/history/${encodeURIComponent(id)}`,{method:'DELETE'});setMessages(x=>{const left=x.filter(mm=>mm.id!==id);return left.length?left:[{role:'assistant',text:greeting(user?.role,user?.display_name),specialist:'Nibiru Core',at:Date.now()}]})}catch(e:any){setError(e.message||'Mesaj silinemedi.')}};
 const clearChat=async()=>{setClearAsk(false);setMenuOpen(false);try{await api(`/api/nibiru/history${historyQuery}`,{method:'DELETE'});setMessages([{role:'assistant',text:greeting(user?.role,user?.display_name),specialist:'Nibiru Core',at:Date.now()}])}catch(e:any){setError(e.message||'Sohbet silinemedi.')}};
 const deleteControl=(m:Message)=>!m.id?null:confirmId===m.id?<span className="nbx-del-ask" role="group" aria-label="Mesaj silinsin mi?">Silinsin mi?<button type="button" className="yes" onClick={()=>void removeMessage(m.id!)}>Sil</button><button type="button" onClick={()=>setConfirmId(null)}>Vazgeç</button></span>
  :<button type="button" className="nbx-del" aria-label="Mesajı sil" title="Mesajı sil" onClick={()=>setConfirmId(m.id!)}><Trash2 size={13}/></button>;
 const renderAssistant=(m:Message,i:number)=>{const typing=typed?.index===i;const shown=typing?m.text.slice(0,typed!.len):m.text;return <>
  {m.specialist&&m.specialist!=='Nibiru Core'&&<div className="nbx-specialist">{m.specialist}</div>}
  <div className="nbc-text">{rich(shown.replace(/^\s*Nibiru\s*:\s*/,''))}{typing&&<span className="nbc-caret" aria-hidden="true"/>}</div>
  {!typing&&<>
   {m.actions?.length?<div className="nbx-actions">{m.actions.map((a,ai)=>a.type==='VIDEO'?<button key={ai} type="button" className="nbx-action video" onClick={()=>setVideo(a)}>▶ {a.label}{a.end!=null?` · ${Math.max(1,Math.round(((a.end||0)-(a.start||0))/60))} dk`:''}</button>:<Link key={ai} className="nbx-action" to={a.to||'/'}>{a.label}</Link>)}</div>:null}
   <NibiruCards cards={m.cards}/>
   {m.coachPlan?.available&&<CoachPlanCard plan={m.coachPlan}/>}
  </>}
  <div className="nbx-foot"><button type="button" className="nbx-listen" disabled={(!ttsReady&&!deviceVoiceReady)||voiceBusy} onClick={()=>void speakMessage(m.text,i)} aria-label={playing===i?'Durdur':'Dinle'}><Volume2 size={14}/> {playing===i?'Durdur':'Dinle'}</button>{m.id&&<span className="nbx-rate"><button type="button" aria-label="Faydalı" aria-pressed={m.feedback===1} className={m.feedback===1?'on':''} onClick={()=>void rate(m,1)}><ThumbsUp size={13}/></button><button type="button" aria-label="Faydalı değil" aria-pressed={m.feedback===-1} className={m.feedback===-1?'on':''} onClick={()=>void rate(m,-1)}><ThumbsDown size={13}/></button></span>}{deleteControl(m)}<span className="nbx-time">{clock(m.at)}</span></div>
 </>};
 const firstName=String(user?.display_name||'').trim().split(/\s+/)[0];
 const clock=(d?:number)=>new Date(d||Date.now()).toLocaleTimeString('tr-TR',{hour:'2-digit',minute:'2-digit'});
 const lastSuggestions=[...messages].reverse().find(m=>m.role==='assistant')?.suggestions;
 const chips=(messages.length===1?items.slice(0,4):lastSuggestions?.length?lastSuggestions:items.slice(0,4));
 const status=recording?'dinliyor…':busy||typed?'yazıyor…':voiceBusy?'ses hazırlanıyor…':user?.role==='STUDENT'?'akademik asistanın':'akademik asistanınız';
 const voiceNote=ttsReady?'':deviceVoiceReady?(voicePref.allowOnline?'Dinle düğmesi seçtiğiniz doğal çevrim içi sesi kullanır; adınız okunacak metinden çıkarılır.':'Dinle düğmesi cihazınızın yerel Türkçe sesini kullanır.'):voiceStatusLoaded?'Bu cihazda yerel Türkçe ses bulunamadı; yazılı sohbeti kullanabilirsiniz.':'';
 const pickStudent=(id:string)=>{if(id===selectedStudentId||busy)return;deviceSpeechRef.current?.cancel();audioRef.current?.pause();setPlaying(null);setSelectedStudentId(id)};
 const[menuOpen,setMenuOpen]=useState(false);
 const[prefsOpen,setPrefsOpen]=useState(false);const[theme,setTheme]=useState(()=>readTheme());const[themeOpen,setThemeOpen]=useState(false);
 const[push,setPush]=useState(()=>pushState());const[pushMsg,setPushMsg]=useState('');
 const togglePush=async()=>{setPushMsg('');try{if(push==='on'){await disablePush();setPush('off')}else{await enablePush();setPush('on');setPushMsg('Bildirimler açıldı. Nibiru yazınca telefonunuz haber verir.')}}catch(e:any){setPushMsg(e?.message||'Bildirimler açılamadı.')}setPush(p=>p==='on'?'on':pushState())};
 const note=<p className="nbx-note">Nibiru yanılabilir; önemli kararları öğretmenle{user?.role==='STUDENT'?' ve rehber öğretmeninle':''} birlikte ver{user?.role==='STUDENT'?'':'in'}.{voiceNote?` ${voiceNote}`:''}</p>;
 const standaloneApp=typeof window!=='undefined'&&(window.matchMedia?.('(display-mode: standalone)').matches||(navigator as any).standalone===true);
 const pushAsk=(push==='ask'&&standaloneApp)?<div className="nbx-ask"><Bell size={16}/><span>Nibiru size yazınca telefonunuz haber versin mi?</span><button type="button" onClick={()=>void togglePush()}>Aç</button></div>:pushMsg?<div className="nbx-ask ok"><span>{pushMsg}</span></div>:null;
 // owner, 24 Nov 2026: "veli Nibiru'yu WhatsApp gibi kullansın" — a full-screen conversation; ANUNEX is one tap away
 return <div className={`nbx role-${String(user?.role||'').toLowerCase()}`} data-theme={theme}>
  <header className="nbx-head">
   <NibiruMark size={42} state={visualState} title="Nibiru"/>
   <div className="nbx-who"><strong>Nibiru</strong><small aria-live="polite">{status}</small></div>
   <button type="button" className="nbx-icon" aria-label="Seçenekler" aria-expanded={menuOpen} onClick={()=>setMenuOpen(v=>!v)}><MoreVertical size={19}/></button>
   <Link to="/" className="nbx-anunex" aria-label="ANUNEX paneline geç"><LayoutGrid size={16}/><span>ANUNEX</span></Link>
  </header>
  {user?.role==='PARENT'&&students.length>0&&<div className="nbx-kids" role="tablist" aria-label="Hangi öğrencimiz hakkında konuşalım?">{students.map((s:any)=><button key={s.id} type="button" role="tab" aria-selected={selectedStudentId===s.id} className={selectedStudentId===s.id?'on':''} disabled={busy} onClick={()=>pickStudent(s.id)}>{String(s.name).split(/\s+/)[0]} · {s.grade_level}. sınıf</button>)}</div>}
  {menuOpen&&<div className="nbx-menu" role="dialog" aria-label="Nibiru seçenekleri">
   {deviceVoices.length>0&&!ttsReady&&<button type="button" onClick={()=>{setVoiceSettingsOpen(true);setMenuOpen(false)}}><Volume2 size={16}/> Ses ayarları</button>}
   <button type="button" onClick={()=>{setMenuOpen(false);window.dispatchEvent(new Event(NIBIRU_INSTALL_EVENT))}}><Smartphone size={16}/> Nibiru’yu telefonuma ekle</button>
   {push!=='unsupported'&&<button type="button" onClick={()=>{setMenuOpen(false);void togglePush()}}>{push==='on'?<><BellOff size={16}/> Bildirimleri kapat</>:<><Bell size={16}/> Bildirimleri aç</>}</button>}
   <button type="button" onClick={()=>{setMenuOpen(false);setPrefsOpen(true)}}><SlidersHorizontal size={16}/> Bildirim tercihlerim</button>
   <button type="button" aria-expanded={themeOpen} onClick={()=>setThemeOpen(v=>!v)}><Palette size={16}/> Tema</button>
   {themeOpen&&<div className="nbx-themes" role="radiogroup" aria-label="Tema">{NIBIRU_THEMES.map(t=><button key={t.id} type="button" role="radio" aria-checked={theme===t.id} className={theme===t.id?'on':''} onClick={()=>{setTheme(t.id);saveTheme(t.id)}}><i style={{background:t.swatch}}/>{t.label}</button>)}</div>}
   {clearAsk?<div className="nbx-del-ask wide" role="group" aria-label="Sohbet silinsin mi?">Tüm sohbet silinsin mi? Geri alınamaz.<button type="button" className="yes" onClick={()=>void clearChat()}>Sil</button><button type="button" onClick={()=>setClearAsk(false)}>Vazgeç</button></div>
    :<button type="button" onClick={()=>setClearAsk(true)}><Trash2 size={16}/> Sohbeti temizle</button>}
   <div className="nbx-menu-passkey"><PasskeyAccess/></div>
  </div>}
  {prefsOpen&&<div className="nbx-sheet"><NibiruNotifyPrefs role={user?.role} onClose={()=>setPrefsOpen(false)}/></div>}
  {voiceSettingsOpen&&<div className="nbx-sheet"><NibiruVoiceSettings voices={deviceVoices} pref={voicePref} onSave={saveVoice} onPreview={previewVoice} onClose={()=>setVoiceSettingsOpen(false)}/></div>}
  {user?.role==='SUPER_ADMIN'&&capabilityLab?.enabled&&<div className="nbx-lab"><span>Test öğrencisi</span><select value={labStudentId} onChange={e=>setLabStudentId(e.target.value)}>{(capabilityLab.students||[]).map((student:any)=><option key={student.id} value={student.id}>{student.first_name} {student.last_name} · {student.class_name||'Sınıf yok'}</option>)}</select></div>}
  <main className="nbx-thread" aria-live="polite">
   {pushAsk}
   {messages.map((m,i)=>{const d=dayLabel(m.at),prev=i?dayLabel(messages[i-1].at):'';return <Fragment key={m.id||i}>{d!==prev&&<span className="nbx-day">{d}</span>}{i===0&&note}{m.role==='assistant'?<div className={`nbx-msg nibiru${m.origin==='PROACTIVE'?' first':''}`}>{renderAssistant(m,i)}</div>
    :<div className="nbx-msg me"><p>{m.text}</p><span className="nbx-time">{deleteControl(m)}{clock(m.at)} <CheckCheck size={14} aria-label="iletildi"/></span></div>}</Fragment>})}
   {busy&&<div className="nbx-msg nibiru typing" aria-label="Nibiru yazıyor"><i/><i/><i/></div>}
   {error&&<div className="nbx-error" role="alert">{error}</div>}
   <div ref={endRef}/>
  </main>
  {video&&<div className="nbc-video" role="dialog" aria-label={video.title||'Konu videosu'}><div className="nbc-video-box"><div className="nbc-video-head"><strong>{video.title||'Konu videosu'}</strong><button type="button" className="ghost" onClick={()=>setVideo(null)}>Kapat</button></div>{clipEmbed(video.url,video.start,video.end)?<div className="nbc-frame"><iframe title={video.title||'Konu videosu'} src={clipEmbed(video.url,video.start,video.end)!} allow="encrypted-media; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/></div>:<a href={video.url} target="_blank" rel="noreferrer">Videoyu aç</a>}</div></div>}
  {chips.length>0&&<div className="nbx-chips">{chips.map(q=><button key={q} type="button" disabled={busy} onClick={()=>void ask(q)}>{q}</button>)}</div>}
  <div className="nbx-bar">
   <textarea rows={1} value={text} onChange={e=>{setText(e.target.value);e.target.style.height='auto';e.target.style.height=Math.min(140,e.target.scrollHeight)+'px'}} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();void ask()}}} placeholder={voiceBusy?'Ses işleniyor…':recording?'Nibiru dinliyor…':'Mesaj yazın…'} maxLength={1200} aria-label="Mesaj"/>
   {text.trim()?<button type="button" className="nbx-send" onClick={()=>void ask()} disabled={busy||voiceBusy} aria-label="Gönder"><Send size={19}/></button>
    :<button type="button" className={`nbx-send${recording?' rec':''}`} onClick={()=>void startRecording()} disabled={busy||voiceBusy||(!sttConfigured&&Boolean(voiceStatus))} title="Bas-konuş; en fazla 45 saniye" aria-label={recording?'Kaydı bitir':'Konuş'}>{recording?<Square size={18}/>:<Mic size={20}/>}</button>}
  </div>
  <NibiruInstallGuide/>
  <NibiruIntro role={user?.role}/>
 </div>;
}
