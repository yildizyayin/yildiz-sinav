import { installGlassSounds } from '../lib/glassSounds';

/** The institution's active season; without one, the school year of today's date (a year starts in September). */
export function schoolYearLabel(year?: string | null, now = new Date()) {
  const y = year && /^\d{4}-\d{4}$/.test(year) ? year : (() => { const start = now.getMonth() >= 8 ? now.getFullYear() : now.getFullYear() - 1; return `${start}-${start + 1}`; })();
  return y.replace('-', '–');
}
import { ApprovedAdminNavigation } from './ApprovedAdminNavigation';
import { PageLoader } from './PageLoader';
import { useEffect,useMemo,useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { PrivacyNoticeGate } from './PrivacyNoticeGate';
import { PersonSwitcher } from './PersonSwitcher';
import { Gamepad2, ClipboardList, Orbit, Rocket, Clapperboard, BookCopy, LifeBuoy, Video, Scissors, Activity, BarChart3, Bell, BookMarked, BookOpenCheck, Building2, CalendarDays, CalendarRange, Camera, ChevronRight, ClipboardCheck, Database, FileText, FileUp, FlaskConical, Globe2, GraduationCap, Home, KeyRound, Layers3, Network, ListChecks, LogOut, Megaphone, Menu, MessageCircle, Palette, Printer, ScanLine, ShieldCheck, Sparkles, Target, UserCheck, UserCog, UserRound, Users, UserRoundCheck, X } from 'lucide-react';
import { useAuth, type Role } from '../auth';
import { api } from '../api';
import { activePanelTheme, readPanelTheme } from '../lib/panelTheme';
import { LicenseBoundary } from './LicenseBoundary';
import { NibiruMark,NibiruNavIcon } from './NibiruMark';
import { AnunexBrand } from './AnunexBrand';
import { InstitutionSidebarBrand } from './InstitutionSidebarBrand';
import { ParentDock, StudentDock } from './StudentDock';
import { NibiruFloat } from './NibiruFloat';
import '../student-panel-design.css';
import '../student-colors.css';
import { colorBaseTheme, readStudentColor } from '../lib/studentColors';
import { PeekHost } from './PeekCard';
import { StudentNav } from './StudentNav';
import '../student-nav.css';
import { ORBIT_ROLES, OrbitThemePicker, isDarkOrbit, useBranchTheme, useOrbitTheme } from './OrbitTheme';

type NavItem={to:string;label:string;icon:any;feature?:string;children?:NavItem[]};
type NavGroup={label:string;items:NavItem[]};
type GroupedRole='SUPER_ADMIN'|'INSTITUTION_MANAGER';
type StaffGroupedRole='TEACHER'|'GUIDANCE_TEACHER';

const groupedNav: Record<GroupedRole, NavGroup[]> = {
  SUPER_ADMIN: [
    { label:'GENEL', items:[
      {to:'/',label:'Ana Sayfa',icon:Home},{to:'/calendar',label:'Takvim Merkezi',icon:CalendarDays},
      {to:'/admin-center',label:'Yönetim Merkezi',icon:Network},
      {to:'/standard-readiness',label:'Hazırlık Merkezi',icon:ShieldCheck},
    ]},
    { label:'SINAV MERKEZİ', items:[
      {to:'/exam-center',label:'Sınav Merkezi',icon:ClipboardCheck,children:[
        {to:'/exam-definitions',label:'Sınav Oluştur',icon:ClipboardCheck},
        {to:'/opticals',label:'Optik Form Ağacı',icon:ScanLine},
        {to:'/camera-test',label:'Optik Test Merkezi',icon:Camera},
      ]},
      {to:'/exams',label:'Sınavlar',icon:ClipboardCheck},
      {to:'/reports',label:'Raporlar',icon:BarChart3},
    ]},
    { label:'OPTİK BASMA', items:[
      {to:'/optical-prepare',label:'Optik Basma',icon:Printer},
      {to:'/optical-design',label:'Baskı Şablonu Tasarla',icon:Printer},
      {to:'/calibration',label:'Yazıcı Kalibrasyonu',icon:Printer},
    ]},
    { label:'İÇERİK VE BELGELER', items:[
      {to:'/content-center',label:'Soru Havuzu & Studio',icon:Layers3,feature:'QUESTION_BANK'},
      {to:'/quick-tests',label:'Hızlı Test',icon:Scissors,feature:'STUDIO'},
      {to:'/question-team',label:'Soru Havuzu Ekibi',icon:Activity,feature:'QUESTION_BANK'},
      {to:'/worksheet-admin',label:'Föy Merkezi',icon:BookOpenCheck},
      {to:'/worksheet-calendar',label:'Föy Takvimi',icon:CalendarDays},
      {to:'/outcomes',label:'Kazanım Haritası',icon:Target},{to:'/kazanim-videolari',label:'Kazanım Videoları',icon:Video},
      {to:'/written-scenarios',label:'Ortak Yazılı Senaryoları',icon:FileText},
      {to:'/written-rubrics',label:'Yazılı Rubrikleri',icon:ListChecks},
      {to:'/written-papers',label:'Yazılı Kâğıtları',icon:FileText},
      {to:'/transfers',label:'Veri Dosyaları',icon:FileUp},
    ]},
    { label:'KURUMLAR VE ERİŞİM', items:[
      {to:'/institutions',label:'Kurumlar',icon:Building2},
      {to:'/seasons',label:'Dönemler',icon:CalendarDays},
      {to:'/membership-orders',label:'Üyelik Siparişleri',icon:KeyRound},
      {to:'/students',label:'Öğrenciler',icon:Users},
      {to:'/activation-requests',label:'Aktivasyon Talepleri',icon:UserCheck},
      {to:'/users',label:'Kullanıcılar',icon:UserCog},
      {to:'/access-accounts',label:'Öğrenci / Veli Erişimi',icon:KeyRound},
      {to:'/teacher-assignments',label:'Öğretmen Atamaları',icon:ShieldCheck},
    ]},
    { label:'PLATFORM', items:[
      {to:'/exam-channels',label:'Sonuç Yayınları ve Çöp Kutusu',icon:Globe2},
      {to:'/completion-center',label:'Tamamlama Merkezi',icon:ListChecks},
      {to:'/security',label:'Güvenlik',icon:ShieldCheck},
      {to:'/result-network',label:'Sonuç Ağı',icon:Globe2},
      {to:'/attendance',label:'Yoklama Gözetimi',icon:UserCheck},
      {to:'/live-lessons',label:'Canlı Ders',icon:Video,feature:'LIVE'},
      {to:'/privacy-notices',label:'KVKK Metinleri',icon:ShieldCheck},
      {to:'/privacy-processors',label:'KVKK Veri İşleyenler',icon:ShieldCheck},
      {to:'/nibiru',label:'Nibiru',icon:NibiruNavIcon},
      {to:'/nibiru-admin',label:'Nibiru Yönetimi',icon:MessageCircle}, { to: '/evren-merkezi', label: 'Evren Merkezi', icon: Orbit, feature:'LEARNING_UNIVERSE' }, { to: '/video-hikayeler', label: 'Videolu Hikâyeler', icon: Clapperboard, feature:'LEARNING_UNIVERSE' }, { to: '/canli-kitaplar', label: 'Canlı Kitaplar', icon: BookOpenCheck, feature:'LEARNING_UNIVERSE' }, { to: '/kesif-lablar', label: 'Keşif Lab', icon: FlaskConical, feature:'LEARNING_UNIVERSE' }, { to: '/oyunlar', label: 'Oyunlar', icon: Gamepad2, feature:'LEARNING_UNIVERSE' },
      {to:'/guidance-admin',label:'RBA & Rehberlik Testleri',icon:ClipboardCheck},
      {to:'/rehberlik-onaylari',label:'Rehberlik Onayları',icon:ShieldCheck},
      {to:'/pilot-basvurulari',label:'Pilot Başvuruları',icon:Building2},
      {to:'/agent-center',label:'AI Ajan Merkezi',icon:Activity},
      {to:'/licenses',label:'Lisanslar',icon:KeyRound},
      {to:'/theme-management',label:'Tema & Özel Günler',icon:Palette},
      {to:'/settings',label:'Ayarlar',icon:Palette},
      {to:'/feature-lab',label:'Feature Lab',icon:FlaskConical},
      {to:'/enterprise',label:'Enterprise',icon:Building2,feature:'ENTERPRISE'},
      {to:'/academic-target-admin',label:'Resmî Hedef Verileri',icon:Target},
      {to:'/official-question-intelligence',label:'Çıkmış Soru & Kazanım',icon:BarChart3},
      {to:'/curriculum',label:'Müfredat & Kazanımlar',icon:BookMarked},
      {to:'/bulk-operations',label:'Toplu İşlemler',icon:Layers3},
      {to:'/demo-mode',label:'Sentetik Demo',icon:FlaskConical},
      {to:'/scale',label:'Ölçek Altyapısı',icon:Database},
      {to:'/notifications',label:'Bildirimler',icon:Bell},
      {to:'/profile',label:'Profil',icon:UserRound},
    ]},
  ],
  // owner (30 Nov 2026, Faz 1): the institution runs its school, not the platform — optical printing,
  // print templates, printer calibration, optical test, Nibiru administration, enterprise,
  // outcome videos, Dejavu, Evren tasks and the super-admin question bank screen are not on this menu.
  // owner (30 Nov 2026, Faz 2): eight headings instead of 34 items; everything else is a sub-item.
  INSTITUTION_MANAGER: [
    { label:'GENEL', items:[
      {to:'/',label:'Bugün',icon:Home},
      {to:'/students',label:'Sınıflar ve Öğrenciler',icon:Users,children:[
        {to:'/attendance',label:'Yoklama',icon:UserCheck},
        {to:'/access-accounts',label:'Öğrenci / Veli Erişimi',icon:KeyRound},
        {to:'/transfers',label:'Veri Dosyaları',icon:FileUp},
      ]},
      {to:'/users',label:'Kadro',icon:UserCog,children:[
        {to:'/teacher-assignments',label:'Öğretmen Atamaları',icon:ShieldCheck},
        {to:'/ogretmen-bildirimleri',label:'Öğretmen Bildirimleri',icon:MessageCircle},
      ]},
      {to:'/exam-center',label:'Sınavlar',icon:ClipboardCheck,children:[
        {to:'/exams',label:'Sınav Listesi',icon:ClipboardCheck},
        {to:'/cevap-anahtarlari',label:'Cevap Anahtarları',icon:KeyRound},
        {to:'/opticals',label:'Optik Form Ağacı',icon:ScanLine},
      ]},
      {to:'/reports',label:'Raporlar',icon:BarChart3,children:[
        {to:'/reports',label:'Raporlar',icon:BarChart3},
        {to:'/karne',label:'Dönem Karnesi',icon:ClipboardList},
      ]},
      {to:'/kazanim-destek',label:'Destek',icon:LifeBuoy},
      {to:'/worksheets',label:'İçerik',icon:Layers3,children:[
        {to:'/soru-havuzu',label:'Soru Havuzu',icon:Layers3,feature:'STUDIO'},
        {to:'/quick-tests',label:'Hızlı Test',icon:Scissors,feature:'STUDIO'},
        {to:'/assignments',label:'Ödev Merkezi',icon:BookOpenCheck,feature:'ASSIGNMENTS'},
        {to:'/canli-kitaplar',label:'Canlı Kitaplar',icon:BookOpenCheck,feature:'LEARNING_UNIVERSE'},
        {to:'/kesif-lablar',label:'Keşif Lab',icon:FlaskConical,feature:'LEARNING_UNIVERSE'},
        {to:'/oyunlar',label:'Oyunlar',icon:Gamepad2,feature:'LEARNING_UNIVERSE'},
        {to:'/dejavu',label:'Dejavu Kitapları',icon:BookCopy},
        {to:'/worksheet-calendar',label:'Föy Takvimi',icon:CalendarDays},
        {to:'/written-scenarios',label:'Ortak Yazılı Senaryoları',icon:FileText},
        {to:'/written-papers',label:'Yazılı Kâğıtları',icon:FileText},
      ]},
      {to:'/announcements',label:'İletişim',icon:Megaphone,children:[
        {to:'/calendar',label:'Takvim',icon:CalendarDays},
        {to:'/nibiru',label:'Nibiru',icon:NibiruNavIcon},
        {to:'/notifications',label:'Bildirimler',icon:Bell},
      ]},
    ]},
    { label:'HESAP', items:[
      {to:'/settings',label:'Ayarlar ve Logo',icon:Palette},
      {to:'/profile',label:'Profil',icon:UserRound},
    ]},
  ],
};

const nav: Record<Role, NavItem[]> = {
  SUPER_ADMIN: [
    { to: '/', label: 'Ana Sayfa', icon: Home }, { to: '/rehberlik-ozeti', label: 'Rehberlik Özeti', icon: LifeBuoy }, { to: '/calendar', label: 'Takvimim', icon: CalendarDays }, { to: '/standard-readiness', label: 'Standard Hazırlık', icon: ShieldCheck },
    { to: '/exam-center', label: 'Sınav Merkezi', icon: ClipboardCheck },
    { to: '/exam-channels', label: 'Sonuç Yayınları', icon: Globe2 },
    { to: '/result-network', label: 'Sonuç Ağı', icon: Globe2 },
    { to: '/attendance', label: 'Yoklama Gözetimi', icon: UserCheck }, { to: '/live-lessons', label: 'Canlı Ders', icon: Video, feature:'LIVE' },
    { to: '/nibiru', label: 'Nibiru', icon: NibiruNavIcon }, { to: '/nibiru-admin', label: 'Nibiru Yönetimi', icon: MessageCircle }, { to: '/evren-merkezi', label: 'Evren Merkezi', icon: Orbit, feature:'LEARNING_UNIVERSE' }, { to: '/video-hikayeler', label: 'Videolu Hikâyeler', icon: Clapperboard, feature:'LEARNING_UNIVERSE' }, { to: '/canli-kitaplar', label: 'Canlı Kitaplar', icon: BookOpenCheck, feature:'LEARNING_UNIVERSE' }, { to: '/kesif-lablar', label: 'Keşif Lab', icon: FlaskConical, feature:'LEARNING_UNIVERSE' }, { to: '/oyunlar', label: 'Oyunlar', icon: Gamepad2, feature:'LEARNING_UNIVERSE' }, { to: '/guidance-admin', label: 'RBA & Rehberlik Testleri', icon: ClipboardCheck }, { to: '/agent-center', label: 'AI Ajan Merkezi', icon: Activity }, { to: '/licenses', label: 'Lisanslar', icon: KeyRound },
    { to: '/theme-management', label: 'Tema & Özel Günler', icon: Palette },
    { to: '/question-team', label: 'Soru Havuzu Ekibi', icon: Activity,feature:'QUESTION_BANK' }, { to: '/feature-lab', label: 'Feature Lab', icon: FlaskConical }, { to: '/content-center', label: 'Soru Havuzu', icon: Layers3, feature:'QUESTION_BANK' }, { to: '/soru-onay', label: 'Toplu Soru Onayı', icon: ListChecks, feature:'QUESTION_BANK' }, { to: '/enterprise', label: 'Enterprise', icon: Building2, feature:'ENTERPRISE' },
    { to: '/academic-target-admin', label: 'Resmî Hedef Verileri', icon: Target }, { to: '/official-question-intelligence', label: 'Çıkmış Soru & Kazanım', icon: BarChart3 }, { to: '/institutions', label: 'Kurumlar', icon: Building2 }, { to: '/curriculum', label: 'Müfredat & Kazanımlar', icon: BookMarked }, { to: '/written-scenarios', label: 'Ortak Yazılı Senaryoları', icon: FileText }, { to: '/written-rubrics', label: 'Yazılı Rubrikleri', icon: ListChecks }, { to: '/written-papers', label: 'Yazılı Kâğıtları', icon: FileText },
    { to: '/exam-definitions', label: 'Sınav Ekle', icon: ClipboardCheck }, { to: '/exams', label: 'Sınav Listesi', icon: ClipboardCheck },
    { to: '/students', label: 'Öğrenciler', icon: Users }, { to: '/activation-requests', label: 'Aktivasyon Talepleri', icon: UserCheck }, { to: '/users', label: 'Kullanıcılar', icon: UserCog }, { to: '/access-accounts', label: 'Öğrenci/Veli Erişimi', icon: KeyRound }, { to: '/teacher-assignments', label: 'Öğretmen Atamaları', icon: ShieldCheck }, { to: '/seasons', label: 'Sezonlar', icon: CalendarRange },
    { to: '/opticals', label: 'Optik Form Ağacı', icon: ScanLine }, { to: '/optical-design', label: 'Baskı Şablonu Tasarla', icon: Printer }, { to: '/optical-prepare', label: 'Optik Basma', icon: Printer }, { to: '/camera-test', label: 'Optik Test Merkezi', icon: Camera }, { to: '/calibration', label: 'Yazıcı Kalibrasyonu', icon: Printer },
    { to: '/worksheet-admin', label: 'Föy Merkezi', icon: BookOpenCheck }, { to: '/worksheet-calendar', label: 'Föy Takvimi', icon: CalendarDays }, { to: '/bulk-operations', label: 'Toplu İşlemler', icon: Layers3 }, { to: '/demo-mode', label: 'Sentetik Demo', icon: FlaskConical }, { to: '/scale', label: 'Ölçek Altyapısı', icon: Database },
    { to: '/transfers', label: 'Veri Transferi', icon: FileUp }, { to: '/reports', label: 'Raporlar', icon: BarChart3 }, { to: '/notifications', label: 'Bildirimler', icon: Bell }, { to: '/privacy-notices', label: 'KVKK Metinleri', icon: ShieldCheck }, { to: '/profile', label: 'Profil', icon: UserRound },
  ],
  INSTITUTION_MANAGER: [
    { to: '/', label: 'Kurum Paneli V2', icon: Home }, { to: '/exam-center', label: 'Sınav Merkezi', icon: ClipboardCheck }, { to: '/nibiru', label: 'Nibiru', icon: NibiruNavIcon }, 
    { to: '/soru-havuzu', label: 'Soru Havuzu', icon: Layers3, feature:'STUDIO' }, 
    { to: '/announcements', label: 'Duyuru Merkezi', icon: Megaphone }, { to: '/worksheet-calendar', label: 'Föy Takvimi', icon: CalendarDays }, { to: '/exam-definitions', label: 'Sınav Ekle', icon: ClipboardCheck }, { to: '/students', label: 'Öğrenciler', icon: Users },
    { to: '/attendance', label: 'Yoklama', icon: UserCheck }, { to: '/assignments', label: 'Ödev Merkezi', icon: BookOpenCheck, feature:'ASSIGNMENTS' }, { to: '/canli-kitaplar', label: 'Canlı Kitaplar', icon: BookOpenCheck, feature:'LEARNING_UNIVERSE' }, { to: '/kesif-lablar', label: 'Keşif Lab', icon: FlaskConical, feature:'LEARNING_UNIVERSE' }, { to: '/oyunlar', label: 'Oyunlar', icon: Gamepad2, feature:'LEARNING_UNIVERSE' },
    { to: '/activation-requests', label: 'Aktivasyon Talepleri', icon: UserCheck }, { to: '/users', label: 'Kullanıcılar', icon: UserCog }, { to: '/access-accounts', label: 'Öğrenci/Veli Erişimi', icon: KeyRound }, { to: '/teacher-assignments', label: 'Öğretmen Atamaları', icon: ShieldCheck }, { to: '/seasons', label: 'Sezonlar', icon: CalendarRange }, { to: '/opticals', label: 'Optik Form Ağacı', icon: ScanLine }, 
    { to: '/reports', label: 'Raporlar', icon: BarChart3 }, { to: '/karne', label: 'Dönem Karnesi', icon: ClipboardList },
    { to: '/worksheets', label: 'Föy Merkezi', icon: BookOpenCheck }, { to: '/dejavu', label: 'Dejavu Kitapları', icon: BookCopy }, { to: '/written-scenarios', label: 'Ortak Yazılı Senaryoları', icon: FileText }, { to: '/written-papers', label: 'Yazılı Kâğıtları', icon: FileText }, { to: '/transfers', label: 'Veri Transferi', icon: FileUp }, { to: '/notifications', label: 'Bildirimler', icon: Bell }, { to: '/profile', label: 'Profil', icon: UserRound },
  ],
  TEACHER: [
    { to: '/', label: 'Ana Sayfa', icon: Home }, { to: '/rehberime-yaz', label: 'Rehbere Bildir', icon: MessageCircle }, { to: '/ders-hedefleri', label: 'Haftalık Ders Hedefi', icon: CalendarRange }, { to: '/rehberlik-etkinliklerim', label: 'Rehberlik Etkinlikleri', icon: Users }, { to: '/calendar', label: 'Takvimim', icon: CalendarDays }, { to: '/nibiru', label: 'Nibiru', icon: NibiruNavIcon }, { to: '/soru-havuzu', label: 'Soru Havuzu', icon: Layers3, feature:'STUDIO' }, { to: '/announcements', label: 'Duyurular', icon: Megaphone }, { to: '/worksheet-calendar', label: 'Föy Takvimi', icon: CalendarDays }, { to: '/classes', label: 'Sınıflarım', icon: GraduationCap }, { to: '/exams', label: 'Sınavlar', icon: ClipboardCheck },
    { to: '/outcomes', label: 'Kazanımlar', icon: Target }, { to: '/karne', label: 'Dönem Karnesi', icon: ClipboardList }, { to: '/kazanim-videolari', label: 'Kazanım Videoları', icon: Video }, { to: '/kazanim-destek', label: 'Kazanım Desteği', icon: LifeBuoy }, { to: '/evren-gorevleri', label: 'Evren Görevleri', icon: Orbit, feature:'LEARNING_UNIVERSE' }, { to: '/sinif-yarisi', label: 'Sınıf Uzay Yarışı', icon: Rocket, feature:'LEARNING_UNIVERSE' }, { to: '/video-hikayeler', label: 'Videolu Hikâyeler', icon: Clapperboard, feature:'LEARNING_UNIVERSE' }, { to: '/canli-kitaplar', label: 'Canlı Kitaplar', icon: BookOpenCheck, feature:'LEARNING_UNIVERSE' }, { to: '/kesif-lablar', label: 'Keşif Lab', icon: FlaskConical, feature:'LEARNING_UNIVERSE' }, { to: '/oyunlar', label: 'Oyunlar', icon: Gamepad2, feature:'LEARNING_UNIVERSE' }, { to: '/written-scenarios', label: 'Ortak Yazılı', icon: FileText }, { to: '/written-rubrics', label: 'Yazılı Rubrikleri', icon: ListChecks }, { to: '/written-papers', label: 'Yazılı Kâğıtları', icon: FileText }, { to: '/worksheets', label: 'Föyler', icon: BookOpenCheck }, { to: '/reports', label: 'Branş Gelişimi', icon: BarChart3 }, { to: '/notifications', label: 'Bildirimler', icon: Bell }, { to: '/profile', label: 'Profil', icon: UserRound },
    { to: '/attendance', label: 'Yoklama', icon: UserCheck }, { to: '/assignments', label: 'Ödev Merkezi', icon: BookOpenCheck, feature:'ASSIGNMENTS' },
  ],
  GUIDANCE_TEACHER: [ // owner (12 Nov 2026): the guidance work first — Bugün, öğrenciler, görüşmeler, erken uyarı, ölçme araçları
    { to: '/', label: 'Bugün', icon: Home }, { to: '/rehberlik/ogrenciler', label: 'Öğrenciler', icon: Users }, { to: '/rehberlik/gorusmeler', label: 'Görüşmeler', icon: MessageCircle }, { to: '/rehberlik/erken-uyari', label: 'Erken Uyarı', icon: Activity }, { to: '/rehberlik/haftalik-program', label: 'Haftalık Program', icon: CalendarRange }, { to: '/rehberlik/yillik-plan', label: 'Yıllık Plan', icon: CalendarDays }, { to: '/rehberlik/etkinlikler', label: 'Sınıf Etkinlikleri', icon: Users }, { to: '/rehberlik/kutuphane', label: 'Kaynak Kütüphanesi', icon: BookMarked }, { to: '/rehberlik/dijital-saglik', label: 'Dijital Sağlık', icon: Activity }, { to: '/rehberlik/raporlar', label: 'Raporlar', icon: BarChart3 }, { to: '/guidance-tests', label: 'Ölçme Araçları', icon: ListChecks,feature:'GUIDANCE_TESTS' }, { to: '/calendar', label: 'Takvimim', icon: CalendarDays }, { to: '/nibiru', label: 'Nibiru', icon: NibiruNavIcon }, { to: '/content-center', label: 'Soru Havuzu & Studio', icon: Layers3,feature:'QUESTION_BANK' }, { to: '/quick-tests', label: 'Hızlı Test', icon: Scissors, feature:'STUDIO' }, { to: '/announcements', label: 'Duyurular', icon: Megaphone }, { to: '/worksheet-calendar', label: 'Föy Takvimi', icon: CalendarDays }, { to: '/classes', label: 'Sınıflarım', icon: GraduationCap }, { to: '/exams', label: 'Sınavlar', icon: ClipboardCheck },
    { to: '/outcomes', label: 'Kazanımlar', icon: Target }, { to: '/karne', label: 'Dönem Karnesi', icon: ClipboardList }, { to: '/kazanim-videolari', label: 'Kazanım Videoları', icon: Video }, { to: '/kazanim-destek', label: 'Kazanım Desteği', icon: LifeBuoy }, { to: '/evren-gorevleri', label: 'Evren Görevleri', icon: Orbit, feature:'LEARNING_UNIVERSE' }, { to: '/sinif-yarisi', label: 'Sınıf Uzay Yarışı', icon: Rocket, feature:'LEARNING_UNIVERSE' }, { to: '/video-hikayeler', label: 'Videolu Hikâyeler', icon: Clapperboard, feature:'LEARNING_UNIVERSE' }, { to: '/canli-kitaplar', label: 'Canlı Kitaplar', icon: BookOpenCheck, feature:'LEARNING_UNIVERSE' }, { to: '/kesif-lablar', label: 'Keşif Lab', icon: FlaskConical, feature:'LEARNING_UNIVERSE' }, { to: '/oyunlar', label: 'Oyunlar', icon: Gamepad2, feature:'LEARNING_UNIVERSE' }, { to: '/written-scenarios', label: 'Ortak Yazılı', icon: FileText }, { to: '/worksheets', label: 'Föyler', icon: BookOpenCheck }, { to: '/reports', label: 'Öğrenci Gelişimi', icon: BarChart3 }, { to: '/notifications', label: 'Bildirimler', icon: Bell }, { to: '/profile', label: 'Profil', icon: UserRound },
    { to: '/attendance', label: 'Yoklama', icon: UserCheck }, { to: '/assignments', label: 'Ödev Merkezi', icon: BookOpenCheck, feature:'ASSIGNMENTS' },
  ],
  STUDENT: [
    { to: '/', label: 'Ana Sayfa', icon: Home }, { to: '/attendance', label: 'Yoklama', icon: UserCheck }, { to: '/calendar', label: 'Takvimim', icon: CalendarDays }, { to: '/nibiru', label: 'Nibiru', icon: NibiruNavIcon }, { to: '/evren', label: 'Öğrenme Evreni', icon: Orbit, feature:'LEARNING_UNIVERSE' }, { to: '/question-practice', label: 'Soru Çöz', icon: ListChecks,feature:'QUESTION_BANK' }, { to: '/cevap-anahtarlari', label: 'Cevap Anahtarları', icon: KeyRound, feature:'ANSWER_KEY_SHARED' }, { to: '/academic-target', label: 'Hedeflerim', icon: Target }, { to: '/assignments', label: 'Ödevlerim', icon: BookOpenCheck, feature:'ASSIGNMENTS' }, { to: '/my-books', label: 'Benim Kitaplarım', icon: BookOpenCheck }, { to: '/student-growth', label: 'Gelişimim', icon: Target,feature:'LEARNING_GRAPH' }, { to: '/rehberligim', label: 'Rehberliğim', icon: CalendarRange }, { to: '/rehberime-yaz', label: 'Rehberime Yaz', icon: MessageCircle }, { to: '/my-results', label: 'Sonuçlarım', icon: ClipboardCheck }, { to: '/karne', label: 'Karnem', icon: ClipboardList }, { to: '/wrong-answers', label: 'Yanlış / Boş Sorularım', icon: ListChecks }, { to: '/worksheets', label: 'Föylerim', icon: BookOpenCheck }, { to: '/notifications', label: 'Bildirimler', icon: Bell }, { to: '/profile', label: 'Profil', icon: UserRound },
  ],
  PARENT: [
    { to: '/', label: 'Ana Sayfa', icon: Home }, { to: '/attendance', label: 'Yoklama', icon: UserCheck }, { to: '/calendar', label: 'Takvimim', icon: CalendarDays }, { to: '/nibiru', label: 'Nibiru', icon: NibiruNavIcon }, { to: '/children', label: 'Çocuklarım', icon: UserRoundCheck }, { to: '/haftalik-program', label: 'Haftalık Program', icon: CalendarRange }, { to: '/ekran-gunlugum', label: 'Ekran Günlüğü', icon: Activity }, { to: '/rehberime-yaz', label: 'Rehber Öğretmeni', icon: MessageCircle }, { to: '/weekly-summary', label: 'Haftalık Özet', icon: CalendarDays }, { to: '/karne', label: 'Karne', icon: ClipboardList }, { to: '/reports', label: 'Gelişim', icon: BarChart3 }, { to: '/notifications', label: 'Bildirimler', icon: Bell }, { to: '/profile', label: 'Profil', icon: UserRound },
  ],
};

/** Teacher and guidance headings (owner, 1 Dec 2026); kept after the flat list so each role's menus stay apart. */
const staffGroupedNav: Record<StaffGroupedRole, NavGroup[]> = {
  // owner (1 Dec 2026): the branch teacher's 25 flat items in seven headings, nothing removed; the daily work first
  TEACHER: [
    { label:'GENEL', items:[
      {to:'/',label:'Bugün',icon:Home},
      {to:'/classes',label:'Sınıflarım',icon:GraduationCap,children:[
        {to:'/attendance',label:'Yoklama',icon:UserCheck},
        {to:'/ders-hedefleri',label:'Haftalık Ders Hedefi',icon:CalendarRange},
        {to:'/calendar',label:'Takvimim',icon:CalendarDays},
        {to:'/etutlerim',label:'Etütlerim',icon:LifeBuoy,feature:'ETUT_GROUP'},
        {to:'/worksheet-calendar',label:'Föy Takvimi',icon:CalendarDays},
      ]},
      {to:'/soru-havuzu',label:'Ödev ve Test',icon:Layers3,children:[
        {to:'/assignments',label:'Ödev Merkezi',icon:BookOpenCheck,feature:'ASSIGNMENTS'},
        {to:'/soru-havuzu/testlerim',label:'Testlerim',icon:ListChecks,feature:'STUDIO'},
        {to:'/quick-tests',label:'Hızlı Test (PDF / fotoğraftan)',icon:Scissors,feature:'STUDIO'},
        {to:'/worksheets',label:'Föyler',icon:BookOpenCheck},
        // owner (16 Dec 2026): "branş öğretmeni dejavu kitaplarına ulaşamasın"
        {to:'/evren-gorevleri',label:'Evren Görevleri',icon:Orbit,feature:'LEARNING_UNIVERSE'},
        {to:'/sinif-yarisi',label:'Sınıf Uzay Yarışı',icon:Rocket,feature:'LEARNING_UNIVERSE'},
        {to:'/video-hikayeler',label:'Videolu Hikâyeler',icon:Clapperboard,feature:'LEARNING_UNIVERSE'},
        {to:'/canli-kitaplar',label:'Canlı Kitaplar',icon:BookOpenCheck,feature:'LEARNING_UNIVERSE'},
        {to:'/kesif-lablar',label:'Keşif Lab',icon:FlaskConical,feature:'LEARNING_UNIVERSE'},
        {to:'/oyunlar',label:'Oyunlar',icon:Gamepad2,feature:'LEARNING_UNIVERSE'},
      ]},
      {to:'/exams',label:'Sınavlar',icon:ClipboardCheck,children:[
        {to:'/cevap-anahtarlari',label:'Cevap Anahtarları',icon:KeyRound},
        {to:'/written-scenarios',label:'Ortak Yazılı',icon:FileText},
        {to:'/written-rubrics',label:'Yazılı Rubrikleri',icon:ListChecks},
        {to:'/written-papers',label:'Yazılı Kâğıtları',icon:FileText},
      ]},
      {to:'/reports',label:'Gelişim',icon:BarChart3,children:[
        {to:'/karne',label:'Dönem Karnesi',icon:ClipboardList},
        {to:'/kazanim-destek',label:'Kazanım Desteği',icon:LifeBuoy},
        {to:'/outcomes',label:'Kazanımlar',icon:Target},
        {to:'/kazanim-videolari',label:'Kazanım Videoları',icon:Video},
      ]},
      {to:'/announcements',label:'İletişim',icon:Megaphone,children:[
        {to:'/rehberime-yaz',label:'Rehbere Bildir',icon:MessageCircle},
        {to:'/rehberlik-etkinliklerim',label:'Rehberlik Etkinlikleri',icon:Users},
        {to:'/notifications',label:'Bildirimler',icon:Bell},
      ]},
      {to:'/nibiru',label:'Nibiru',icon:NibiruNavIcon},
    ]},
    { label:'HESAP', items:[{to:'/profile',label:'Profil',icon:UserRound}]},
  ],
  // owner (1 Dec 2026): guidance work first; the branch-teacher pages under "Ders işleri" for a guidance teacher who also teaches
  GUIDANCE_TEACHER: [
    { label:'REHBERLİK', items:[
      {to:'/',label:'Bugün',icon:Home},
      {to:'/rehberlik/ogrenciler',label:'Öğrenciler',icon:Users,children:[
        {to:'/rehberlik/gorusmeler',label:'Görüşmeler',icon:MessageCircle},
        {to:'/rehberlik/erken-uyari',label:'Erken Uyarı',icon:Activity},
        {to:'/guidance-tests',label:'Ölçme Araçları',icon:ListChecks,feature:'GUIDANCE_TESTS'},
      ]},
      {to:'/rehberlik/haftalik-program',label:'Planlama',icon:CalendarRange,children:[
        {to:'/rehberlik/yillik-plan',label:'Yıllık Plan',icon:CalendarDays},
        {to:'/rehberlik/etkinlikler',label:'Sınıf Etkinlikleri',icon:Users},
        {to:'/calendar',label:'Takvimim',icon:CalendarDays},
      ]},
      {to:'/rehberlik/kutuphane',label:'Kaynaklar',icon:BookMarked,children:[
        {to:'/rehberlik/dijital-saglik',label:'Dijital Sağlık',icon:Activity},
      ]},
      {to:'/rehberlik/raporlar',label:'Raporlar',icon:BarChart3,children:[
        {to:'/reports',label:'Öğrenci Gelişimi',icon:BarChart3},
        {to:'/karne',label:'Dönem Karnesi',icon:ClipboardList},
      ]},
      {to:'/announcements',label:'İletişim',icon:Megaphone,children:[
        {to:'/notifications',label:'Bildirimler',icon:Bell},
      ]},
      {to:'/nibiru',label:'Nibiru',icon:NibiruNavIcon},
    ]},
    { label:'DERS İŞLERİ', items:[
      {to:'/classes',label:'Sınıflarım',icon:GraduationCap,children:[
        {to:'/attendance',label:'Yoklama',icon:UserCheck},
        {to:'/worksheet-calendar',label:'Föy Takvimi',icon:CalendarDays},
      ]},
      {to:'/content-center',label:'Ödev ve Test',icon:Layers3,children:[
        {to:'/quick-tests',label:'Hızlı Test (PDF / fotoğraftan)',icon:Scissors,feature:'STUDIO'},
        {to:'/assignments',label:'Ödev Merkezi',icon:BookOpenCheck,feature:'ASSIGNMENTS'},
        {to:'/worksheets',label:'Föyler',icon:BookOpenCheck},
        {to:'/evren-gorevleri',label:'Evren Görevleri',icon:Orbit,feature:'LEARNING_UNIVERSE'},
        {to:'/sinif-yarisi',label:'Sınıf Uzay Yarışı',icon:Rocket,feature:'LEARNING_UNIVERSE'},
        {to:'/video-hikayeler',label:'Videolu Hikâyeler',icon:Clapperboard,feature:'LEARNING_UNIVERSE'},
        {to:'/canli-kitaplar',label:'Canlı Kitaplar',icon:BookOpenCheck,feature:'LEARNING_UNIVERSE'},
        {to:'/kesif-lablar',label:'Keşif Lab',icon:FlaskConical,feature:'LEARNING_UNIVERSE'},
        {to:'/oyunlar',label:'Oyunlar',icon:Gamepad2,feature:'LEARNING_UNIVERSE'},
      ]},
      {to:'/exams',label:'Sınavlar',icon:ClipboardCheck,children:[
        {to:'/cevap-anahtarlari',label:'Cevap Anahtarları',icon:KeyRound},
        {to:'/written-scenarios',label:'Ortak Yazılı',icon:FileText},
      ]},
      {to:'/kazanim-destek',label:'Kazanım Desteği',icon:LifeBuoy,children:[
        {to:'/outcomes',label:'Kazanımlar',icon:Target},
        {to:'/kazanim-videolari',label:'Kazanım Videoları',icon:Video},
      ]},
    ]},
    { label:'HESAP', items:[{to:'/profile',label:'Profil',icon:UserRound}]},
  ],
};
const allGroupedNav: Record<GroupedRole|StaffGroupedRole, NavGroup[]> = { ...groupedNav, ...staffGroupedNav };

export function Layout() {
  const { user, institution, logout } = useAuth();
  const navigate = useNavigate();
  const [enabledFeatures,setEnabledFeatures]=useState<Set<string>>(new Set());
  const [mobileNavOpen,setMobileNavOpen]=useState(false);
  const [panelExperience,setPanelExperience]=useState<any>(null);
  const [themeRevision,setThemeRevision]=useState(0);
  const [logoutError,setLogoutError]=useState('');
  useEffect(()=>{if(!user||user.role==='SUPER_ADMIN')return;void api<any>('/api/platform/features').then(r=>setEnabledFeatures(prev=>new Set([...(r.features||[]).filter((f:any)=>Number(f.effective_enabled||0)===1).map((f:any)=>String(f.feature_key)),...(prev.has('ETUT_GROUP')?['ETUT_GROUP']:[]),...(prev.has('ANSWER_KEY_SHARED')?['ANSWER_KEY_SHARED']:[])]))).catch(()=>setEnabledFeatures(new Set()));},[user?.id,user?.role]);
  // owner (16 Dec 2026): "etütlerim kısmı çalışmıyor" → "grubu olana görünsün": Etütlerim shows only when the teacher has a group
  // Öğrenci: Cevap Anahtarları yalnız paylaşılan bir anahtar varsa menüde görünür.
  useEffect(()=>{if(user?.role!=='STUDENT')return;void api<any>('/api/answer-keys').then(r=>{if((r.exams||[]).length)setEnabledFeatures(prev=>new Set([...prev,'ANSWER_KEY_SHARED']))}).catch(()=>undefined);},[user?.id,user?.role]);
  useEffect(()=>{if(!user||!['TEACHER','GUIDANCE_TEACHER'].includes(user.role))return;void api<any>('/api/v2/etut/mine').then(r=>{if((r.groups||[]).length)setEnabledFeatures(prev=>new Set([...prev,'ETUT_GROUP']))}).catch(()=>undefined);},[user?.id,user?.role]);
  // owner (10 Nov 2026): glass-touch sounds on the student panel (synthesised, switchable in Görünüm ayarları)
  useEffect(()=>{if(user?.role!=='STUDENT'&&user?.role!=='PARENT')return;return installGlassSounds()},[user?.role]); // owner (11 Nov 2026): parents too
  useEffect(()=>{if(!user)return;void api<any>('/api/panel-experience').then(setPanelExperience).catch(()=>setPanelExperience(null))},[user?.id,user?.role,user?.institution_id]);
  useEffect(()=>{const refresh=()=>setThemeRevision(value=>value+1);window.addEventListener('anunex-theme-change',refresh);return()=>window.removeEventListener('anunex-theme-change',refresh)},[]);
  const visibleNav=useMemo(()=>user?nav[user.role].filter(item=>!item.feature||user.role==='SUPER_ADMIN'||enabledFeatures.has(item.feature)):[],[user,enabledFeatures]);
  const location=useLocation();
  const moduleView=location.pathname.startsWith('/calendar')?'planning-center':location.pathname.startsWith('/exam-center')||location.pathname.startsWith('/exam-channels')||location.pathname.startsWith('/exams')||location.pathname.startsWith('/exam-definitions')||location.pathname.startsWith('/exams/')?'exam-center':location.pathname.startsWith('/optical-prepare')||location.pathname.startsWith('/optical-design')||location.pathname.startsWith('/calibration')?'deimos-printing':location.pathname.startsWith('/opticals')?'phobos-optical':location.pathname.startsWith('/optical-')||location.pathname.startsWith('/camera-test')?'optical-operations':location.pathname.startsWith('/question-team')||location.pathname.startsWith('/content-center')||location.pathname.startsWith('/worksheet')||location.pathname.startsWith('/outcomes')?'content-center':location.pathname.startsWith('/guidance')?'guidance-center':location.pathname.startsWith('/attendance')||location.pathname.startsWith('/assignments')||location.pathname.startsWith('/worksheet-calendar')?'planning-center':location.pathname.startsWith('/reports')||location.pathname.startsWith('/result-network')?'results-center':location.pathname.startsWith('/nibiru')||location.pathname.startsWith('/agent-center')?'ai-center':'general';
  const groupedItems=useMemo(()=>{
    if(!user || !(user.role in allGroupedNav)) return null;
    const allowed=(item:NavItem)=>!item.feature||user.role==='SUPER_ADMIN'||enabledFeatures.has(item.feature);
    return allGroupedNav[user.role as GroupedRole|StaffGroupedRole].map(group=>({...group,items:group.items.filter(allowed).map(item=>item.children?{...item,children:item.children.filter(allowed)}:item)}));
  },[user,enabledFeatures]);
  const [openGroups,setOpenGroups]=useState<Record<string,boolean>>({});
  const isRouteActive=(to:string)=>{
    const path=to.split('?')[0];
    return path==='/' ? location.pathname==='/' : location.pathname===path || location.pathname.startsWith(path+'/');
  };
  const hasActiveChild=(item:NavItem)=>Boolean(item.children?.some(child=>isRouteActive(child.to)));
  const renderGroupedItem=(item:NavItem,index:number,groupLabel:string):any=>{
    const Icon=item.icon;
    const exact=item.to==='/'||item.to==='/exam-center'||item.to==='/exam-center/upload'||item.to==='/exam-center/catalog';
    const children=item.children||[];
    if(!children.length) return <NavLink key={`${groupLabel}-${item.to}-${index}`} style={navTone(item.to)} to={item.to} end={exact} onClick={()=>setMobileNavOpen(false)} className={({isActive})=>isActive?'nav-item active':'nav-item'}><Icon size={18}/><span>{item.label}</span></NavLink>;
    return <div className={`nav-item-parent ${hasActiveChild(item)?'has-active-child':''}`} key={`${groupLabel}-${item.to}-${index}`}>
      <NavLink style={navTone(item.to)} to={item.to} end={exact} onClick={()=>setMobileNavOpen(false)} className={({isActive})=>isActive?'nav-item active':'nav-item'}><Icon size={18}/><span>{item.label}</span><ChevronRight className="nav-parent-chevron" size={14}/></NavLink>
      <div className="nav-subitems">{children.map((child,childIndex)=>renderGroupedItem(child,childIndex,`${groupLabel}-${item.to}`))}</div>
    </div>;
  };
  const [orbitChoice,orbitTheme,setOrbitChoice]=useOrbitTheme(user?.id);
  const [branch,branchOn,setBranchOn]=useBranchTheme(user?.id,user?.role);
  if (!user) return null;
  const allowedThemeKeys=(panelExperience?.allowedThemes||[]).map((theme:any)=>String(theme.theme_key));
  void themeRevision; // re-read after the appearance page saves
  const baseTheme=activePanelTheme(readPanelTheme(user.id),allowedThemeKeys,panelExperience?.specialDay?.theme_key,panelExperience?.defaultTheme||'ANUNEX_STANDARD');
  const studentColor=user.role==='STUDENT'&&!panelExperience?.specialDay?.theme_key?readStudentColor(user.id):null;
  const activeTheme=colorBaseTheme(studentColor,baseTheme,panelExperience?.specialDay?.theme_key);
  const orbitOn=ORBIT_ROLES.includes(user.role);
  return <div className={`app-shell role-${user.role.toLowerCase()} ${mobileNavOpen?'nav-open':''}${orbitOn?` orbit${isDarkOrbit(orbitTheme)?' orbit-dark':''}`:''}`} data-panel-theme={activeTheme} data-student-color={studentColor||undefined} data-panel-module={moduleView} data-orbit={orbitOn?orbitTheme:undefined} data-branch={orbitOn&&branch&&branchOn?branch:undefined}>
    <button className="nav-scrim" aria-label="Menüyü kapat" onClick={()=>setMobileNavOpen(false)}/>
    {typeof window!=='undefined'&&window.location.hostname==='tanitim.anunex.com'&&<div className="tanitim-ribbon" role="note">TANITIM ORTAMI · örnek veriler</div>}
    <aside className="sidebar" aria-label="Ana menü">
      <div className="brand">{user.role==='INSTITUTION_MANAGER'?<InstitutionSidebarBrand fallbackName={institution?.name}/>:<AnunexBrand compact inverse tagline/>}<button className="mobile-nav-close" aria-label="Menüyü kapat" onClick={()=>setMobileNavOpen(false)}><X size={20}/></button></div>
      {user.role==='SUPER_ADMIN' && activeTheme==='ANUNEX_STANDARD' ? <ApprovedAdminNavigation items={[...visibleNav,...(groupedItems?.flatMap(group=>group.items)||[])]} displayName={user.display_name} onNavigate={()=>setMobileNavOpen(false)} onLogout={async()=>{try{await logout();navigate('/login')}catch(e:any){setLogoutError(e.message)}}}/> : <>
      <div className="user-card sidebar-workspace"><div className="avatar">{user.display_name.charAt(0)}</div><div><strong>{user.display_name}</strong><small>{roleName(user.role)}{institution?.name ? ` · ${institution.name}` : ''}</small></div></div>
      {user.role==='STUDENT'?<StudentNav items={visibleNav} onNavigate={()=>setMobileNavOpen(false)}/>:      <nav className={groupedItems ? 'grouped-sidebar-nav' : undefined}>
        {groupedItems ? groupedItems.map((group) => {
          const activeGroup=group.items.some(item=>isRouteActive(item.to)||hasActiveChild(item));
          const open=openGroups[group.label] ?? activeGroup;
          return <section className={`nav-group ${open?'open':''}`} style={navTone(group.items[0]?.to || '/')} key={group.label}>
            <button type="button" className="nav-group-toggle" aria-expanded={open} onClick={()=>setOpenGroups(current=>({...current,[group.label]:!open}))}><span>{group.label}</span><ChevronRight size={14}/></button>
            {open && <div className="nav-group-items">{group.items.map((item,index)=>renderGroupedItem(item,index,group.label))}</div>}
          </section>;
        }) : visibleNav.map((item) => { const Icon=item.icon; return <NavLink key={item.to} style={navTone(item.to)} to={item.to} end={item.to==='/' } onClick={()=>setMobileNavOpen(false)} className={({isActive})=>isActive?'nav-item active':'nav-item'}><Icon size={19}/><span>{item.label}</span></NavLink>; })}
      </nav>}
      <div className="sidebar-footer">
        <div className="nibiru-sidebar-card"><NibiruMark size={36} state="active"/><div><strong>Nibiru AI</strong><span>Akademik asistan</span></div><ChevronRight size={16}/></div>
        <button className="ghost sidebar-logout" onClick={async()=>{try{await logout();navigate('/login')}catch(e:any){setLogoutError(e.message)}}}><LogOut size={18}/>Çıkış</button>
      </div>
      </>}

    </aside>
    <main className="main-area">
      <header className="topbar"><button className="mobile-menu-button" aria-label="Menüyü aç" aria-expanded={mobileNavOpen} onClick={()=>setMobileNavOpen(true)}><Menu size={22}/></button><div className="topbar-context"><span className="eyebrow">{schoolYearLabel(institution?.academic_year)} Eğitim Dönemi</span><strong>{institution?.name || (user.role==='SUPER_ADMIN'?'Anunex Platform Yönetimi':'')}</strong></div><div className="topbar-actions">{user.role!=='SUPER_ADMIN'&&<PersonSwitcher/>}{ORBIT_ROLES.includes(user.role)?<OrbitThemePicker choice={orbitChoice} onChange={setOrbitChoice} branch={branch} branchOn={branchOn} onBranch={setBranchOn}/>:<div className="status neutral"><Sparkles size={15}/> Çalışma alanı</div>}<NavLink to="/notifications" className="topbar-icon" aria-label="Bildirimler"><Bell size={19}/><i/></NavLink><NavLink to="/nibiru" className="nibiru-topbar"><NibiruMark size={23} state="active" title="Nibiru AI Akademik Zekâ"/><span>Nibiru AI</span></NavLink></div></header>
      {panelExperience?.specialDay&&<div className="special-day-banner" style={{background:`linear-gradient(90deg,${panelExperience.specialDay.accent_color},${panelExperience.specialDay.accent_color}dd)`}}><Sparkles size={20}/><div><strong>{panelExperience.specialDay.title}</strong><span>{panelExperience.specialDay.short_message}</span></div></div>}
      <div className="page-wrap"><PrivacyNoticeGate/>{logoutError&&<div className="alert error" role="alert">{logoutError}</div>}<LicenseBoundary><PageLoader routeKey={location.pathname+location.search}><Outlet/></PageLoader></LicenseBoundary><PeekHost/></div>
    </main>
    {user.role==='STUDENT'&&<StudentDock items={visibleNav} onMenu={()=>setMobileNavOpen(true)}/>}
    {(user.role==='STUDENT'||user.role==='PARENT')&&<NibiruFloat/>}
    {user.role==='PARENT'&&<ParentDock onMenu={()=>setMobileNavOpen(true)}/>}
  </div>;
}

function roleName(role: Role) {
  return ({ SUPER_ADMIN:'Süper Admin',INSTITUTION_MANAGER:'Kurum Yöneticisi',TEACHER:'Branş Öğretmeni',GUIDANCE_TEACHER:'Rehber Öğretmeni',STUDENT:'Öğrenci',PARENT:'Veli' } as const)[role];
}


function navTone(path:string):React.CSSProperties {
 const tone=path.includes('exam')?'#a75c3c':path.includes('optical')||path.includes('calibration')?'#8c785b':path.includes('nibiru')||path.includes('agent')?'#b38a3e':path.includes('guidance')?'#b58b58':path.includes('report')||path.includes('result')?'#466d86':path.includes('worksheet')||path.includes('content')?'#6c8559':path.includes('calendar')||path.includes('assignment')?'#367264':'#56776c';
 return {'--nav-accent':tone} as React.CSSProperties;
}
