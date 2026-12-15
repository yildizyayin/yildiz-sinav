import { useEffect, useMemo, useState } from 'react';
import { FilePlus2, FileUp, RefreshCw } from 'lucide-react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { ExamCenter } from './ExamCenter';
import '../exam-mars.css';
import '../exam-workspace.css';
import './approved-exam-list.css';
import { useAuth } from '../auth';

type ExamRow = {
  id:string; title:string; exam_type:string; grade_level:number|null; academic_year:string; status:string;
  publisher_name:string|null; participant_count:number; booklet_codes:string|null; app_channel_status?:string|null;
};
// A032: every status has a Turkish label; archived exams are reachable from their own filter.
const STATUS_LABEL:Record<string,string>={DRAFT:'Taslak',ACTIVE:'Hazır',CLOSED:'Kapandı',ARCHIVED:'Arşivde'};

/** Owner (15 Dec 2026): for a centre exam the school sees "Uygula" (upload the optical answers) or, once applied, "Sonuçlar". */
export function managerExamAction(r: any): 'APPLY' | 'RESULTS' | 'PREPARING' {
  if (Number(r.participant_count || 0) > 0) return 'RESULTS';
  return r.status === 'ACTIVE' || r.status === 'CLOSED' ? 'APPLY' : 'PREPARING';
}
function ManagerExamActions({ r }: { r: any }) {
  const a = managerExamAction(r), id = encodeURIComponent(r.id);
  if (a === 'RESULTS') return <span style={{ display: 'inline-flex', gap: 6, flexWrap: 'wrap' }}><Link className="primary approved-exam-view" to={`/reports?examId=${id}`} aria-label={`${r.title} — Sonuçlar`}>Sonuçlar</Link><Link className="secondary approved-exam-view" to={`/exams/${id}/evaluate`} aria-label={`${r.title} — Optik ekle`}>Optik ekle</Link></span>;
  if (a === 'APPLY') return <Link className="primary approved-exam-view" to={`/exams/${id}/evaluate`} aria-label={`${r.title} — Uygula`}>Uygula</Link>;
  return <span className="status neutral">Hazırlanıyor</span>;
}

export function ExamCenterHub(){
  const { user } = useAuth();
  // owner (15 Dec 2026): a school does not open the centre's exam definition — it applies the exam or reads its results.
  const isCentralForManager = (r: any) => user?.role === 'INSTITUTION_MANAGER' && r.scope !== 'INSTITUTION';
  // owner (3 Nov): search, type and year filters; the choice is remembered on this device
  const saved=(()=>{try{return JSON.parse(localStorage.getItem('anunex.examFilters')||'{}')||{}}catch{return {}}})();
  const [query,setQuery]=useState('');
  const [status,setStatus]=useState<string>(saved.status||'');
  const [type,setType]=useState<string>(saved.type||'');
  const [year,setYear]=useState<string>(saved.year||'');
  useEffect(()=>{try{localStorage.setItem('anunex.examFilters',JSON.stringify({status,type,year}))}catch{/* storage may be blocked */}},[status,type,year]);
  const [params]=useSearchParams();
  const mode=params.get('mode');
  const examId=params.get('examId');
  const [rows,setRows]=useState<ExamRow[]>([]);
  const [error,setError]=useState('');
  const [loading,setLoading]=useState(false);

  const load=async()=>{
    setLoading(true);setError('');
    try{const r=await api<any>(`/api/platform/exam-center/catalog${status==='ARCHIVED'?'?archived=1':''}`);setRows(r.exams||[])}
    catch(e:any){setError(e.message||'Sınavlar yüklenemedi.')}
    finally{setLoading(false)}
  };
  useEffect(()=>{void load()},[status==='ARCHIVED']);
  const words=query.toLocaleLowerCase('tr-TR').split(/\s+/).filter(Boolean);
  const visible=useMemo(()=>rows.filter(r=>(!status || r.status===status) && (!type || r.exam_type===type) && (!year || (r as any).academic_year===year) && words.every(w=>`${r.title} ${r.publisher_name||''} ${r.exam_type||''} ${(r as any).grade_level||''}`.toLocaleLowerCase('tr-TR').includes(w))),[rows,query,status,type,year]);
  const types=useMemo(()=>[...new Set(rows.map(r=>r.exam_type).filter(Boolean))].sort(),[rows]);
  const years=useMemo(()=>[...new Set(rows.map(r=>(r as any).academic_year).filter(Boolean))].sort().reverse(),[rows]);

  if(mode==='upload'&&examId) return <Navigate to={`/exams/${encodeURIComponent(examId)}/evaluate`} replace/>;
  if(mode==='upload'||mode==='catalog') return <ExamCenter/>;

  return <div className="exam-workspace approved-exam-list">
    <div className="exam-center-simple-head"><div><span className="eyebrow">SINAV MERKEZİ</span><h1>Kayıtlı sınavlar</h1><p>Sınav adına tıklayın; detay, rapor ve yönetim işlemleri ayrı çalışma alanında açılsın.</p></div><div className="exam-center-simple-actions"><button className="ghost" onClick={()=>void load()} disabled={loading}><RefreshCw size={15}/> Yenile</button><Link className="secondary" to="/exam-center?mode=upload"><FileUp size={16}/> Sınav Yükle</Link><Link className="primary" to="/exam-definitions"><FilePlus2 size={16}/> Sınav Ekle</Link></div></div>
    {error&&<div className="alert error">{error}</div>}
    <section className="panel exam-center-simple-list">
    <div className="exam-filter-row"><label>Sınav ara<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Ad, yayınevi, tür: ÇAP TYT 1"/></label><label>Durum<select value={status} onChange={e=>setStatus(e.target.value)}><option value="">Tüm durumlar</option><option value="DRAFT">Taslak</option><option value="ACTIVE">Hazır</option><option value="CLOSED">Kapandı</option><option value="ARCHIVED">Arşiv</option></select></label><label>Tür<select value={type} onChange={e=>setType(e.target.value)}><option value="">Tüm türler</option>{types.map(t=><option key={t} value={t}>{t==='STANDARD'?'Okul / sınıf':t}</option>)}</select></label><label>Eğitim yılı<select value={year} onChange={e=>setYear(e.target.value)}><option value="">Tüm yıllar</option>{years.map(y=><option key={y} value={y}>{y}</option>)}</select></label>{user?.role==='SUPER_ADMIN'&&<Link className="secondary" to="/exam-channels">Yayın ve kanal yönetimi</Link>}</div>
      {visible.length?<><p className="approved-exam-scroll-hint">Diğer sütunlar için tabloyu yatay kaydırabilirsiniz.</p><div className="table-card"><table><thead><tr><th>Sınav</th><th>Tür / sınıf</th><th>Katılım</th><th>Kitapçık</th><th>Durum</th><th>İşlemler</th></tr></thead><tbody>{visible.map(r=><tr key={r.id}><td>{isCentralForManager(r)?<strong className="approved-exam-title">{r.title}</strong>:<Link to={`/exam-center/${encodeURIComponent(r.id)}`} className="approved-exam-title" style={{fontWeight:800,textDecoration:'none'}}>{r.title}</Link>}<br/><small>{r.academic_year}{r.publisher_name?` · ${r.publisher_name}`:''}</small></td><td>{r.exam_type} · {r.grade_level?`${r.grade_level}. sınıf`:'-'}</td><td>{Number(r.participant_count||0).toLocaleString('tr-TR')}</td><td>{r.booklet_codes||'—'}</td><td><span className={`status ${r.status==='ACTIVE'?'ok':r.status==='DRAFT'?'warn':'neutral'}`}>{STATUS_LABEL[r.status]||r.status}</span>{r.status!=='DRAFT'&&r.app_channel_status&&r.app_channel_status!=='ACTIVE'&&<><br/><small className="muted">Kurumlara yayında değil</small></>}</td><td>{isCentralForManager(r)?<ManagerExamActions r={r}/>:<Link className="secondary approved-exam-view" to={`/exam-center/${encodeURIComponent(r.id)}`} aria-label={`${r.title} — Görüntüle`}>Görüntüle</Link>}</td></tr>)}</tbody></table></div></>:<div className="empty-state"><FilePlus2/><strong>{loading ? 'Sınavlar yükleniyor…' : rows.length ? 'Aramaya uygun sınav bulunamadı' : status==='ARCHIVED' ? 'Arşivde sınav yok' : 'Henüz eklenmiş sınav yok'}</strong><span>{rows.length ? 'Arama veya durum filtresini değiştirin.' : 'Önce Sınav Ekle ile bir sınav kartı oluşturun.'}</span></div>}
    </section>
  </div>;
}
