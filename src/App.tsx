import { lazy, Suspense } from 'react';
import { useFeatures } from './lib/useFeatures';
import { PageLoader } from './components/PageLoader';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth, type Role } from './auth';
import { Layout } from './components/Layout';

const NibiruDirect=lazy(()=>import('./pages/NibiruDirect').then(module=>({default:module.NibiruDirect})));
const CalendarCenter=lazy(()=>import('./pages/CalendarCenter').then(module=>({default:module.CalendarCenter})));
const Login=lazy(()=>import('./pages/Login').then(module=>({default:module.Login})));
const StudentStandardHome=lazy(()=>import('./pages/StudentStandardHome').then(module=>({default:module.StudentStandardHome})));
const StudentTargetsV2=lazy(()=>import('./pages/StudentTargetsV2').then(module=>({default:module.StudentTargetsV2})));
const StudentExperienceSettings=lazy(()=>import('./pages/StudentExperienceSettings').then(module=>({default:module.StudentExperienceSettings})));
const StudentQuestionReview=lazy(()=>import('./pages/StudentQuestionReview').then(module=>({default:module.StudentQuestionReview})));
const StudentQuestionPractice=lazy(()=>import('./pages/StudentQuestionPractice').then(module=>({default:module.StudentQuestionPractice})));
const StudentBooks=lazy(()=>import('./pages/StudentBooks').then(module=>({default:module.StudentBooks})));
const StandardReadiness=lazy(()=>import('./pages/StandardReadiness').then(module=>({default:module.StandardReadiness})));
const SuperAdminStandardHome=lazy(()=>import('./pages/StandardRoleHomes').then(module=>({default:module.SuperAdminStandardHome})));
const TeacherToday=lazy(()=>import('./pages/TeacherToday').then(module=>({default:module.TeacherToday})));
const TeacherStandardHome=lazy(()=>import('./pages/StandardRoleHomes').then(module=>({default:module.TeacherStandardHome})));
const ParentGlassHome=lazy(()=>import('./pages/ParentGlassHome').then(module=>({default:module.ParentGlassHome})));
const InstitutionPanelV2=lazy(()=>import('./pages/InstitutionPanelV2').then(module=>({default:module.InstitutionPanelV2})));
const Institutions=lazy(()=>import('./pages/Institutions').then(module=>({default:module.Institutions})));
const Exams=lazy(()=>import('./pages/Exams').then(module=>({default:module.Exams})));
const ExamChannelManagement=lazy(()=>import('./pages/ExamChannelManagement'));
const ExamCenter=lazy(()=>import('./pages/ExamCenter').then(module=>({default:module.ExamCenter})));
const ExamCenterHub=lazy(()=>import('./pages/ExamCenterHub').then(module=>({default:module.ExamCenterHub})));
const ExamDetail=lazy(()=>import('./pages/ExamDetail').then(module=>({default:module.ExamDetail})));
const ExamEvaluate=lazy(()=>import('./pages/ExamEvaluate').then(module=>({default:module.ExamEvaluate})));
const ExamDefinitions=lazy(()=>import('./pages/ExamDefinitions').then(module=>({default:module.ExamDefinitions})));
const StudentExamResults=lazy(()=>import('./pages/StudentExamResults').then(module=>({default:module.StudentExamResults})));
const Students=lazy(()=>import('./pages/Students').then(module=>({default:module.Students})));
const Classes=lazy(()=>import('./pages/Classes').then(module=>({default:module.Classes})));
const Outcomes=lazy(()=>import('./pages/Outcomes').then(module=>({default:module.Outcomes})));
const Worksheets=lazy(()=>import('./pages/Worksheets').then(module=>({default:module.Worksheets})));
const WorksheetAdmin=lazy(()=>import('./pages/WorksheetAdmin').then(module=>({default:module.WorksheetAdmin})));
// owner (30 Nov 2026): the reports route opens ReportsHub — Kurum / Öğretmen / Öğrenci for the institution manager, the same page for everyone else
const Reports=lazy(()=>import('./pages/ReportsHub').then(module=>({default:module.ReportsHub})));
const Children=lazy(()=>import('./pages/Children').then(module=>({default:module.Children})));
const Transfers=lazy(()=>import('./pages/Transfers').then(module=>({default:module.Transfers})));
const OpticalPrepare=lazy(()=>import('./pages/OpticalPrepare').then(module=>({default:module.OpticalPrepare})));
const OpticalDesign=lazy(()=>import('./pages/OpticalDesign').then(module=>({default:module.OpticalDesign})));
const Calibration=lazy(()=>import('./pages/Calibration').then(module=>({default:module.Calibration})));
const Opticals=lazy(()=>import('./pages/Opticals').then(module=>({default:module.Opticals})));
const UsersPage=lazy(()=>import('./pages/Users').then(module=>({default:module.UsersPage})));
const Seasons=lazy(()=>import('./pages/Seasons').then(module=>({default:module.Seasons})));
const CounselorToday=lazy(()=>import('./pages/guidance/CounselorToday').then(module=>({default:module.CounselorToday})));/* owner 1 Dec: rehber öğretmenin yeni Bugün ekranı */
const EtutAttendance=lazy(()=>import('./pages/EtutAttendance').then(module=>({default:module.EtutAttendance})));/* owner 1 Dec: etüt takvimi ve yoklaması */
const TeacherAssignments=lazy(()=>import('./pages/TeacherStaffing').then(module=>({default:module.TeacherStaffing})));/* owner 1 Dec: Öğretmen Atamaları replaces the one-row-at-a-time screen */
const AccessAccounts=lazy(()=>import('./pages/AccessAccounts').then(module=>({default:module.AccessAccounts})));
const WrittenPapers=lazy(()=>import('./pages/WrittenPapers').then(module=>({default:module.WrittenPapers})));
const WrittenRubrics=lazy(()=>import('./pages/WrittenRubrics').then(module=>({default:module.WrittenRubrics})));
const WrittenScenarios=lazy(()=>import('./pages/WrittenScenarios').then(module=>({default:module.WrittenScenarios})));
const CurriculumAdmin=lazy(()=>import('./pages/CurriculumAdmin').then(module=>({default:module.CurriculumAdmin})));
const CameraTestSheet=lazy(()=>import('./pages/CameraTestSheet').then(module=>({default:module.CameraTestSheet})));
const Profile=lazy(()=>import('./pages/Profile').then(module=>({default:module.Profile})));
const Notifications=lazy(()=>import('./pages/Notifications').then(module=>({default:module.Notifications})));
const ActivationRequests=lazy(()=>import('./pages/ActivationRequests').then(module=>({default:module.ActivationRequests})));
const NibiruExam=lazy(()=>import('./pages/NibiruExam').then(module=>({default:module.NibiruExam})));
const UniverseHome=lazy(()=>import('./pages/UniverseHome').then(module=>({default:module.UniverseHome})));
const UniversePlay=lazy(()=>import('./pages/UniversePlay').then(module=>({default:module.UniversePlay})));
const ClassRaceBoard=lazy(()=>import('./pages/ClassRaceBoard').then(module=>({default:module.ClassRaceBoard})));
const VideoStoryPlay=lazy(()=>import('./pages/VideoStoryPlay').then(module=>({default:module.VideoStoryPlay})));
const VideoStories=lazy(()=>import('./pages/VideoStories').then(module=>({default:module.VideoStories})));
const LiveBooks=lazy(()=>import('./pages/LiveBooks').then(module=>({default:module.LiveBooks})));
const TermReport=lazy(()=>import('./pages/TermReport').then(module=>({default:module.TermReport})));
const KesifLabs=lazy(()=>import('./pages/LiveBooks').then(module=>({default:module.KesifLabs})));
const GameLibrary=lazy(()=>import('./pages/GameLibrary').then(module=>({default:module.GameLibrary})));
const LiveBookPlay=lazy(()=>import('./pages/LiveBookPlay').then(module=>({default:module.LiveBookPlay})));
const ClassRacePlay=lazy(()=>import('./pages/ClassRacePlay').then(module=>({default:module.ClassRacePlay})));
const UniverseCenter=lazy(()=>import('./pages/UniverseCenter').then(module=>({default:module.UniverseCenter})));
const UniverseTasksStaff=lazy(()=>import('./pages/UniverseTasksStaff').then(module=>({default:module.UniverseTasksStaff})));
const DejavuStaff=lazy(()=>import('./pages/DejavuStaff').then(module=>({default:module.DejavuStaff})));
const DejavuSolution=lazy(()=>import('./pages/DejavuSolution').then(module=>({default:module.DejavuSolution})));
const OutcomeSupportQueue=lazy(()=>import('./pages/OutcomeSupportQueue').then(module=>({default:module.OutcomeSupportQueue})));
const NibiruOutcomeLoop=lazy(()=>import('./pages/NibiruOutcomeLoop').then(module=>({default:module.NibiruOutcomeLoop})));
const WrongAnswers=lazy(()=>import('./pages/WrongAnswers').then(module=>({default:module.WrongAnswers})));
const WeeklySummary=lazy(()=>import('./pages/WeeklySummary').then(module=>({default:module.WeeklySummary})));
const BulkOperations=lazy(()=>import('./pages/BulkOperations').then(module=>({default:module.BulkOperations})));
const DemoMode=lazy(()=>import('./pages/DemoMode').then(module=>({default:module.DemoMode})));
const ScaleInfrastructure=lazy(()=>import('./pages/ScaleInfrastructure').then(module=>({default:module.ScaleInfrastructure})));
const Nibiru=lazy(()=>import('./pages/Nibiru').then(module=>({default:module.Nibiru})));
const NibiruAdmin=lazy(()=>import('./pages/NibiruAdmin').then(module=>({default:module.NibiruAdmin})));
const AgentCenter=lazy(()=>import('./pages/AgentCenter').then(module=>({default:module.AgentCenter})));
const Licenses=lazy(()=>import('./pages/Licenses').then(module=>({default:module.Licenses})));
const AnswerKeys=lazy(()=>import('./pages/AnswerKeys').then(module=>({default:module.AnswerKeys})));/* owner 15 Dec 2026: cevap anahtarı paylaşımı */
const AcademicTargetAdmin=lazy(()=>import('./pages/AcademicTargetAdmin').then(module=>({default:module.AcademicTargetAdmin})));
const OfficialQuestionIntelligenceAdmin=lazy(()=>import('./pages/OfficialQuestionIntelligenceAdmin').then(module=>({default:module.OfficialQuestionIntelligenceAdmin})));
const Announcements=lazy(()=>import('./pages/Announcements').then(module=>({default:module.Announcements})));
const WorksheetCalendar=lazy(()=>import('./pages/WorksheetCalendar').then(module=>({default:module.WorksheetCalendar})));
const FeatureLab=lazy(()=>import('./pages/FeatureLab').then(module=>({default:module.FeatureLab})));
const QuestionTeam=lazy(()=>import('./pages/QuestionTeam').then(module=>({default:module.QuestionTeam})));
const ContentCenter=lazy(()=>import('./pages/ContentCenter').then(module=>({default:module.ContentCenter})));
const QuestionBulkApproval=lazy(()=>import('./pages/QuestionBulkApproval').then(module=>({default:module.QuestionBulkApproval})));
const StudentGrowthCenter=lazy(()=>import('./pages/StudentGrowthCenter').then(module=>({default:module.StudentGrowthCenter})));
const EnterpriseCenter=lazy(()=>import('./pages/EnterpriseCenter').then(module=>({default:module.EnterpriseCenter})));
const GuidanceTests=lazy(()=>import('./pages/GuidanceTests').then(module=>({default:module.GuidanceTests})));
const GuidanceAdmin=lazy(()=>import('./pages/GuidanceAdmin').then(module=>({default:module.GuidanceAdmin})));
const GuidanceStudents=lazy(()=>import('./pages/guidance/GuidanceCenter').then(module=>({default:module.GuidanceStudents})));
const GuidanceStudentFile=lazy(()=>import('./pages/guidance/GuidanceCenter').then(module=>({default:module.GuidanceStudentFile})));
const GuidanceMeetings=lazy(()=>import('./pages/guidance/GuidanceCenter').then(module=>({default:module.GuidanceMeetings})));
const GuidanceWarnings=lazy(()=>import('./pages/guidance/GuidanceCenter').then(module=>({default:module.GuidanceWarnings})));
const GuidanceWeekly=lazy(()=>import('./pages/guidance/ProgramViews').then(module=>({default:module.GuidanceWeekly})));
const ProgramEditor=lazy(()=>import('./pages/guidance/ProgramViews').then(module=>({default:module.ProgramEditor})));
const ProgramPrint=lazy(()=>import('./pages/guidance/ProgramViews').then(module=>({default:module.ProgramPrint})));
const ThisWeek=lazy(()=>import('./pages/guidance/ProgramViews').then(module=>({default:module.ThisWeek})));
const ParentWeek=lazy(()=>import('./pages/guidance/ProgramViews').then(module=>({default:module.ParentWeek})));
const SubjectTargets=lazy(()=>import('./pages/guidance/ProgramViews').then(module=>({default:module.SubjectTargets})));
const AnnualPlan=lazy(()=>import('./pages/guidance/ContentViews').then(module=>({default:module.AnnualPlan})));
const ActivityPool=lazy(()=>import('./pages/guidance/ContentViews').then(module=>({default:module.ActivityPool})));
const ResourceLibrary=lazy(()=>import('./pages/guidance/ContentViews').then(module=>({default:module.ResourceLibrary})));
const DigitalHealth=lazy(()=>import('./pages/guidance/ContentViews').then(module=>({default:module.DigitalHealth})));
const TeacherActivities=lazy(()=>import('./pages/guidance/ContentViews').then(module=>({default:module.TeacherActivities})));
const ScreenDiary=lazy(()=>import('./pages/guidance/ContentViews').then(module=>({default:module.ScreenDiary})));
const GuidanceReports=lazy(()=>import('./pages/guidance/ReportsViews').then(module=>({default:module.GuidanceReports})));
const ManagerGuidanceSummary=lazy(()=>import('./pages/guidance/ReportsViews').then(module=>({default:module.ManagerGuidanceSummary})));
const GuidanceApprovals=lazy(()=>import('./pages/guidance/ApprovalsPage').then(module=>({default:module.GuidanceApprovals})));
const StudentHub=lazy(()=>import('./pages/guidance/StudentHub').then(module=>({default:module.StudentHub})));
const PilotApplications=lazy(()=>import('./pages/PilotApplications').then(module=>({default:module.PilotApplications})));
const OutcomeVideos=lazy(()=>import('./pages/OutcomeVideos').then(module=>({default:module.OutcomeVideos})));
const StudentGuidanceReport=lazy(()=>import('./pages/guidance/ReportsViews').then(module=>({default:module.StudentGuidanceReport})));
const RehberimeYaz=lazy(()=>import('./pages/guidance/TeacherReferral').then(module=>({default:module.RehberimeYaz})));/* owner 1 Dec: teachers get their own Rehbere Bildir; students and parents keep theirs */
const TeacherReferralsAdmin=lazy(()=>import('./pages/guidance/TeacherReferralsAdmin').then(module=>({default:module.TeacherReferralsAdmin})));
const MembershipOrders=lazy(()=>import('./pages/MembershipOrders').then(module=>({default:module.MembershipOrders})));
const CompletionCenter=lazy(()=>import('./pages/CompletionCenter').then(module=>({default:module.CompletionCenter})));
const ThemeManagement=lazy(()=>import('./pages/ThemeManagement').then(module=>({default:module.ThemeManagement})));
const AppearanceSettings=lazy(()=>import('./pages/AppearanceSettings').then(module=>({default:module.AppearanceSettings})));
const SmartBoard=lazy(()=>import('./pages/SmartBoard').then(module=>({default:module.SmartBoard})));
const QuestionPoolHome=lazy(()=>import('./pages/QuestionPoolHome').then(module=>({default:module.QuestionPoolHome})));
const TestLibrary=lazy(()=>import('./pages/TestLibrary').then(module=>({default:module.TestLibrary})));
const TestDetail=lazy(()=>import('./pages/TestDetail').then(module=>({default:module.TestDetail})));
const PublicVideo=lazy(()=>import('./pages/PublicVideo').then(module=>({default:module.PublicVideo})));
const BoardRemote=lazy(()=>import('./pages/BoardRemote').then(module=>({default:module.BoardRemote})));
const TestPrepare=lazy(()=>import('./pages/TestPrepare').then(module=>({default:module.TestPrepare})));
const TestReady=lazy(()=>import('./pages/TestReady').then(module=>({default:module.TestReady})));
const PhysicalLink=lazy(()=>import('./pages/PhysicalLink').then(module=>({default:module.PhysicalLink})));
const AttendanceCenter=lazy(()=>import('./pages/AttendanceCenter').then(module=>({default:module.AttendanceCenter})));
const AssignmentsCenter=lazy(()=>import('./pages/AssignmentsCenter').then(module=>({default:module.AssignmentsCenter})));
const QuickTests=lazy(()=>import('./pages/QuickTests').then(module=>({default:module.QuickTests})));
const QuickTestEditor=lazy(()=>import('./pages/QuickTestEditor').then(module=>({default:module.QuickTestEditor})));
const QuickExamTake=lazy(()=>import('./pages/QuickExamTake').then(module=>({default:module.QuickExamTake})));
const MarketingHome=lazy(()=>import('./pages/MarketingHome').then(module=>({default:module.MarketingHome})));
const ResultPortal=lazy(()=>import('./pages/ResultPortal').then(module=>({default:module.ResultPortal})));
const ResultNetworkAdmin=lazy(()=>import('./pages/ResultNetworkAdmin').then(module=>({default:module.ResultNetworkAdmin})));
const AdminCommandCenter=lazy(()=>import('./pages/AdminCommandCenter').then(module=>({default:module.AdminCommandCenter})));
const LiveLessons=lazy(()=>import('./pages/LiveLessons').then(module=>({default:module.LiveLessons})));
const PrivacyNotices=lazy(()=>import('./pages/PrivacyNotices').then(module=>({default:module.PrivacyNotices})));
const PrivacyProcessors=lazy(()=>import('./pages/PrivacyProcessors').then(module=>({default:module.PrivacyProcessors})));
const SecuritySettings=lazy(()=>import('./pages/SecuritySettings').then(module=>({default:module.SecuritySettings})));
const ChangePassword=lazy(()=>import('./pages/ChangePassword').then(module=>({default:module.ChangePassword})));
const ForgotPassword=lazy(()=>import('./pages/PasswordReset').then(module=>({default:module.ForgotPassword})));
const ResetPassword=lazy(()=>import('./pages/PasswordReset').then(module=>({default:module.ResetPassword})));

const ALL_ROLES: Role[] = ['SUPER_ADMIN','INSTITUTION_MANAGER','TEACHER','GUIDANCE_TEACHER','STUDENT','PARENT'];
/** Owner (9 Nov): a page whose feature is off for the institution says so instead of loading and failing. */
function FeatureGate({feature,children}:{feature:string;children:React.ReactNode}){const{has,ready}=useFeatures();if(!ready)return null;if(!has(feature))return <section className="panel feature-off" role="status" style={{maxWidth:640,margin:'32px auto'}}><h2>Bu özellik kurumunda henüz açık değil</h2><p>Kurumun bu özelliği açtığında burada görünecek. Sorunun varsa öğretmenine ya da kurum yöneticine yazabilirsin.</p></section>;return <>{children}</>}
function firstVisitOfSession(){try{if(sessionStorage.getItem('anunex.parentLanded'))return false;sessionStorage.setItem('anunex.parentLanded','1');return true}catch{return false}}
function RoleGate({allowed,children}:{allowed:Role[];children:React.ReactNode}){const{user}=useAuth();if(!user||!allowed.includes(user.role))return <Navigate to="/" replace/>;return <>{children}</>}
function Home(){const{user}=useAuth();if(user?.role==='SUPER_ADMIN')return <AdminCommandCenter/>;if(user?.role==='INSTITUTION_MANAGER')return <InstitutionPanelV2/>;if(user?.role==='GUIDANCE_TEACHER')return <CounselorToday/>;if(user?.role==='TEACHER')return <TeacherToday/>;if(user?.role==='STUDENT')return <StudentStandardHome/>;if(user?.role==='PARENT')return <ParentGlassHome/>;return null}

function AppContent(){
 const{user,loading}=useAuth();const location=useLocation();
 const hostname=typeof window==='undefined'?'':window.location.hostname.toLowerCase();
 const isMarketingPreview=hostname.startsWith('anunex-web.')&&hostname.endsWith('.workers.dev');
 const isResultPreview=hostname.startsWith('anunex-results.')&&hostname.endsWith('.workers.dev');
 const isResultHost=hostname==='sonuc.anunex.com'||isResultPreview||new URLSearchParams(location.search).get('site')==='results';
 const isMarketingHost=hostname==='anunex.com'||hostname==='www.anunex.com'||isMarketingPreview||new URLSearchParams(location.search).get('site')==='marketing';
 if(isResultHost)return <ResultPortal/>;
 if(isMarketingHost)return <MarketingHome/>;
 // cozum.yildizyayin.com (owner, 27 Nov 2026): a QR on the answer sheet opens the solution video with no account —
 // cozum.yildizyayin.com/KOD on the publisher's address, app.anunex.com/c/KOD on the app's own.
 const isSolutionHost=hostname==='cozum.yildizyayin.com';
 if(isSolutionHost||location.pathname.startsWith('/c/'))return <Suspense fallback={<div className="boot">Video yükleniyor…</div>}><Routes><Route path="/c/:code" element={<PublicVideo/>}/>{isSolutionHost&&<Route path="/:code" element={<PublicVideo/>}/>}<Route path="*" element={<PublicVideo/>}/></Routes></Suspense>;
 // S044: the online exam page needs no account (students join with the code their teacher gives).
 if(location.pathname==='/sinav'||location.pathname.startsWith('/sinav/'))return <Suspense fallback={<div className="boot">Sınav yükleniyor…</div>}><Routes><Route path="/sinav" element={<QuickExamTake/>}/><Route path="/sinav/:code" element={<QuickExamTake/>}/></Routes></Suspense>;
 // owner, 10 Dec 2026: "şifremi unuttum" by e-mail opens without an account (the link carries a one-time key)
 if(location.pathname==='/sifremi-unuttum'||location.pathname==='/sifre-yenile')return <Suspense fallback={<div className="boot">Yükleniyor…</div>}><Routes><Route path="/sifremi-unuttum" element={<ForgotPassword/>}/><Route path="/sifre-yenile" element={<ResetPassword/>}/></Routes></Suspense>;
 if(loading)return <div className="boot">Anunex yükleniyor…</div>;
 if((location.pathname==='/nibiru-direct'||(!user&&location.pathname==='/nibiru'))&&!user?.must_change_password)return <NibiruDirect/>;
 // Tahta kumandası: a teacher who scans the board's QR before signing in comes back to the remote after login
 if(!user&&location.pathname.startsWith('/kumanda')){try{sessionStorage.setItem('anunex.afterLogin',location.pathname)}catch{}}
 if(!user&&location.pathname!=='/login')return <Navigate to="/login" replace/>;
 if(user&&user.must_change_password&&location.pathname!=='/change-password')return <Navigate to="/change-password" replace/>;
 if(user&&location.pathname==='/login'){let back='';try{back=sessionStorage.getItem('anunex.afterLogin')||''}catch{}if(back.startsWith('/kumanda')&&user.role!=='PARENT')return <Navigate to={back} replace/>;return <Navigate to={user.role==='PARENT'?'/nibiru':'/'} replace/>;}
 // owner, 24 Nov 2026: a parent opens ANUNEX into Nibiru, once per visit; the ANUNEX button leads on to the panel
 if(user?.role==='PARENT'&&location.pathname==='/'&&firstVisitOfSession())return <Navigate to="/nibiru" replace/>;
 return <Routes>
  <Route path="/login" element={<Login/>}/><Route path="/nibiru" element={<RoleGate allowed={ALL_ROLES}><Nibiru/></RoleGate>}/><Route path="/change-password" element={<ChangePassword/>}/><Route element={<Layout/>}><Route index element={<Home/>}/>
  <Route path="admin-center" element={<RoleGate allowed={['SUPER_ADMIN']}><AdminCommandCenter/></RoleGate>}/>
  <Route path="standard-readiness" element={<RoleGate allowed={['SUPER_ADMIN']}><StandardReadiness/></RoleGate>}/>
  <Route path="theme-management" element={<RoleGate allowed={['SUPER_ADMIN']}><ThemeManagement/></RoleGate>}/>
  <Route path="settings" element={<RoleGate allowed={ALL_ROLES}><AppearanceSettings/></RoleGate>}/>
  <Route path="soru-havuzu" element={<RoleGate allowed={['SUPER_ADMIN','INSTITUTION_MANAGER','TEACHER']}><FeatureGate feature="STUDIO"><QuestionPoolHome/></FeatureGate></RoleGate>}/>
  <Route path="soru-havuzu/hazirla" element={<RoleGate allowed={['SUPER_ADMIN','INSTITUTION_MANAGER','TEACHER']}><FeatureGate feature="STUDIO"><TestPrepare/></FeatureGate></RoleGate>}/>
  <Route path="soru-havuzu/hazirla/:testId" element={<RoleGate allowed={['SUPER_ADMIN','INSTITUTION_MANAGER','TEACHER']}><FeatureGate feature="STUDIO"><TestReady/></FeatureGate></RoleGate>}/>
  <Route path="soru-havuzu/testlerim" element={<RoleGate allowed={['SUPER_ADMIN','INSTITUTION_MANAGER','TEACHER']}><FeatureGate feature="STUDIO"><TestLibrary/></FeatureGate></RoleGate>}/>
  <Route path="soru-havuzu/testlerim/:testId" element={<RoleGate allowed={['SUPER_ADMIN','INSTITUTION_MANAGER','TEACHER']}><FeatureGate feature="STUDIO"><TestDetail/></FeatureGate></RoleGate>}/>
  <Route path="testlerim" element={<Navigate to="/soru-havuzu/testlerim" replace/>}/>
  <Route path="kumanda" element={<RoleGate allowed={['SUPER_ADMIN','INSTITUTION_MANAGER','TEACHER']}><BoardRemote/></RoleGate>}/>
  <Route path="kumanda/:code" element={<RoleGate allowed={['SUPER_ADMIN','INSTITUTION_MANAGER','TEACHER']}><BoardRemote/></RoleGate>}/>
  <Route path="board/:documentId" element={<RoleGate allowed={['SUPER_ADMIN','INSTITUTION_MANAGER','TEACHER']}><SmartBoard/></RoleGate>}/>
  <Route path="k/:key" element={<RoleGate allowed={ALL_ROLES}><PhysicalLink/></RoleGate>}/>
  <Route path="attendance" element={<RoleGate allowed={['SUPER_ADMIN','INSTITUTION_MANAGER','TEACHER','GUIDANCE_TEACHER','STUDENT','PARENT']}><AttendanceCenter/></RoleGate>}/>
  <Route path="assignments" element={<RoleGate allowed={['INSTITUTION_MANAGER','TEACHER','GUIDANCE_TEACHER','STUDENT']}><FeatureGate feature="ASSIGNMENTS"><AssignmentsCenter/></FeatureGate></RoleGate>}/>
  <Route path="completion-center" element={<RoleGate allowed={['SUPER_ADMIN']}><CompletionCenter/></RoleGate>}/><Route path="membership-orders" element={<RoleGate allowed={['SUPER_ADMIN']}><MembershipOrders/></RoleGate>}/><Route path="security" element={<RoleGate allowed={['SUPER_ADMIN']}><SecuritySettings/></RoleGate>}/><Route path="privacy-notices" element={<RoleGate allowed={['SUPER_ADMIN']}><PrivacyNotices/></RoleGate>}/><Route path="privacy-processors" element={<RoleGate allowed={['SUPER_ADMIN']}><PrivacyProcessors/></RoleGate>}/><Route path="live-lessons" element={<RoleGate allowed={ALL_ROLES.filter(role=>role!=='STUDENT')}><FeatureGate feature="LIVE"><LiveLessons/></FeatureGate></RoleGate>}/>
  <Route path="calendar" element={<RoleGate allowed={ALL_ROLES}><CalendarCenter/></RoleGate>}/><Route path="nibiru-admin" element={<RoleGate allowed={['SUPER_ADMIN']}><NibiruAdmin/></RoleGate>}/><Route path="agent-center" element={<RoleGate allowed={['SUPER_ADMIN']}><AgentCenter/></RoleGate>}/>
  <Route path="academic-target" element={<RoleGate allowed={['STUDENT']}><StudentTargetsV2/></RoleGate>}/><Route path="student-settings" element={<RoleGate allowed={['STUDENT']}><StudentExperienceSettings/></RoleGate>}/><Route path="student-games" element={<Navigate to="/evren" replace/>}/><Route path="question-practice" element={<RoleGate allowed={['STUDENT']}><StudentQuestionPractice/></RoleGate>}/><Route path="question-review" element={<RoleGate allowed={['STUDENT']}><StudentQuestionReview/></RoleGate>}/><Route path="my-books" element={<RoleGate allowed={['STUDENT']}><StudentBooks/></RoleGate>}/>
  <Route path="academic-target-admin" element={<RoleGate allowed={['SUPER_ADMIN']}><AcademicTargetAdmin/></RoleGate>}/><Route path="official-question-intelligence" element={<RoleGate allowed={['SUPER_ADMIN']}><OfficialQuestionIntelligenceAdmin/></RoleGate>}/>
  <Route path="cevap-anahtarlari" element={<RoleGate allowed={['SUPER_ADMIN','INSTITUTION_MANAGER','TEACHER','GUIDANCE_TEACHER','STUDENT']}><AnswerKeys/></RoleGate>}/><Route path="announcements" element={<RoleGate allowed={['INSTITUTION_MANAGER','TEACHER','GUIDANCE_TEACHER']}><Announcements/></RoleGate>}/><Route path="worksheet-calendar" element={<RoleGate allowed={['SUPER_ADMIN','INSTITUTION_MANAGER','TEACHER','GUIDANCE_TEACHER']}><WorksheetCalendar/></RoleGate>}/><Route path="licenses" element={<RoleGate allowed={['SUPER_ADMIN']}><Licenses/></RoleGate>}/><Route path="profile" element={<RoleGate allowed={ALL_ROLES}><Profile/></RoleGate>}/><Route path="notifications" element={<RoleGate allowed={ALL_ROLES}><Notifications/></RoleGate>}/>
  <Route path="exam-channels" element={<RoleGate allowed={['SUPER_ADMIN']}><ExamChannelManagement/></RoleGate>}/>
  <Route path="result-network" element={<RoleGate allowed={['SUPER_ADMIN']}><ResultNetworkAdmin/></RoleGate>}/>
  <Route path="institutions" element={<RoleGate allowed={['SUPER_ADMIN']}><Institutions/></RoleGate>}/><Route path="curriculum" element={<RoleGate allowed={['SUPER_ADMIN']}><CurriculumAdmin/></RoleGate>}/><Route path="written-papers" element={<RoleGate allowed={['SUPER_ADMIN','INSTITUTION_MANAGER','TEACHER']}><WrittenPapers/></RoleGate>}/><Route path="written-rubrics" element={<RoleGate allowed={['SUPER_ADMIN','TEACHER']}><WrittenRubrics/></RoleGate>}/><Route path="written-scenarios" element={<RoleGate allowed={['SUPER_ADMIN','INSTITUTION_MANAGER','TEACHER','GUIDANCE_TEACHER']}><WrittenScenarios/></RoleGate>}/><Route path="exam-center" element={<RoleGate allowed={['SUPER_ADMIN','INSTITUTION_MANAGER']}><ExamCenterHub/></RoleGate>}/><Route path="exam-center/upload" element={<RoleGate allowed={['SUPER_ADMIN','INSTITUTION_MANAGER']}><ExamCenter/></RoleGate>}/><Route path="exam-center/catalog" element={<RoleGate allowed={['SUPER_ADMIN','INSTITUTION_MANAGER']}><ExamCenter/></RoleGate>}/><Route path="exam-center/:examId" element={<RoleGate allowed={['SUPER_ADMIN','INSTITUTION_MANAGER']}><ExamDetail/></RoleGate>}/><Route path="exams" element={<RoleGate allowed={['SUPER_ADMIN','INSTITUTION_MANAGER','TEACHER','GUIDANCE_TEACHER']}><Exams/></RoleGate>}/><Route path="exam-definitions" element={<RoleGate allowed={['SUPER_ADMIN','INSTITUTION_MANAGER']}><ExamDefinitions/></RoleGate>}/><Route path="exams/:examId/evaluate" element={<RoleGate allowed={['SUPER_ADMIN','INSTITUTION_MANAGER']}><ExamEvaluate/></RoleGate>}/><Route path="camera-test" element={<RoleGate allowed={['SUPER_ADMIN']}><CameraTestSheet/></RoleGate>}/>
  <Route path="students" element={<RoleGate allowed={['SUPER_ADMIN','INSTITUTION_MANAGER']}><Students/></RoleGate>}/><Route path="activation-requests" element={<RoleGate allowed={['SUPER_ADMIN','INSTITUTION_MANAGER']}><ActivationRequests/></RoleGate>}/><Route path="users" element={<RoleGate allowed={['SUPER_ADMIN','INSTITUTION_MANAGER']}><UsersPage/></RoleGate>}/><Route path="access-accounts" element={<RoleGate allowed={['SUPER_ADMIN','INSTITUTION_MANAGER']}><AccessAccounts/></RoleGate>}/><Route path="etutlerim" element={<RoleGate allowed={['TEACHER','GUIDANCE_TEACHER','INSTITUTION_MANAGER']}><EtutAttendance/></RoleGate>}/><Route path="teacher-assignments" element={<RoleGate allowed={['SUPER_ADMIN','INSTITUTION_MANAGER']}><TeacherAssignments/></RoleGate>}/><Route path="ogretmen-bildirimleri" element={<RoleGate allowed={['INSTITUTION_MANAGER']}><TeacherReferralsAdmin/></RoleGate>}/><Route path="seasons" element={<RoleGate allowed={['SUPER_ADMIN','INSTITUTION_MANAGER']}><Seasons/></RoleGate>}/>
  <Route path="classes" element={<RoleGate allowed={['TEACHER','GUIDANCE_TEACHER']}><Classes/></RoleGate>}/><Route path="outcomes" element={<RoleGate allowed={['TEACHER','GUIDANCE_TEACHER','STUDENT']}><Outcomes/></RoleGate>}/><Route path="worksheets" element={<RoleGate allowed={['SUPER_ADMIN','INSTITUTION_MANAGER','TEACHER','GUIDANCE_TEACHER','STUDENT']}><Worksheets/></RoleGate>}/><Route path="worksheet-admin" element={<RoleGate allowed={['SUPER_ADMIN']}><WorksheetAdmin/></RoleGate>}/><Route path="reports" element={<RoleGate allowed={['SUPER_ADMIN','INSTITUTION_MANAGER','TEACHER','GUIDANCE_TEACHER','PARENT']}><Reports/></RoleGate>}/>
  <Route path="rehberlik/ogrenciler" element={<RoleGate allowed={['GUIDANCE_TEACHER']}><GuidanceStudents/></RoleGate>}/><Route path="rehberlik/ogrenciler/:id" element={<RoleGate allowed={['GUIDANCE_TEACHER']}><GuidanceStudentFile/></RoleGate>}/><Route path="rehberlik/gorusmeler" element={<RoleGate allowed={['GUIDANCE_TEACHER']}><GuidanceMeetings/></RoleGate>}/><Route path="rehberlik/erken-uyari" element={<RoleGate allowed={['GUIDANCE_TEACHER']}><GuidanceWarnings/></RoleGate>}/><Route path="rehberlik/haftalik-program" element={<RoleGate allowed={['GUIDANCE_TEACHER']}><GuidanceWeekly/></RoleGate>}/><Route path="rehberlik/haftalik-program/yazdir" element={<RoleGate allowed={['GUIDANCE_TEACHER']}><ProgramPrint/></RoleGate>}/><Route path="rehberlik/haftalik-program/:id" element={<RoleGate allowed={['GUIDANCE_TEACHER']}><ProgramEditor/></RoleGate>}/><Route path="rehberlik/haftalik-program/:id/yazdir" element={<RoleGate allowed={['GUIDANCE_TEACHER','STUDENT','PARENT']}><ProgramPrint/></RoleGate>}/><Route path="bu-haftam" element={<RoleGate allowed={['STUDENT']}><ThisWeek/></RoleGate>}/><Route path="haftalik-program" element={<RoleGate allowed={['PARENT']}><ParentWeek/></RoleGate>}/><Route path="ders-hedefleri" element={<RoleGate allowed={['TEACHER']}><SubjectTargets/></RoleGate>}/><Route path="rehberlik/yillik-plan" element={<RoleGate allowed={['GUIDANCE_TEACHER']}><AnnualPlan/></RoleGate>}/><Route path="rehberlik/etkinlikler" element={<RoleGate allowed={['GUIDANCE_TEACHER']}><ActivityPool/></RoleGate>}/><Route path="rehberlik/kutuphane" element={<RoleGate allowed={['GUIDANCE_TEACHER']}><ResourceLibrary/></RoleGate>}/><Route path="rehberlik/dijital-saglik" element={<RoleGate allowed={['GUIDANCE_TEACHER']}><DigitalHealth/></RoleGate>}/><Route path="rehberlik-etkinliklerim" element={<RoleGate allowed={['TEACHER']}><TeacherActivities/></RoleGate>}/><Route path="ekran-gunlugum" element={<RoleGate allowed={['STUDENT','PARENT']}><ScreenDiary/></RoleGate>}/><Route path="rehberlik/raporlar" element={<RoleGate allowed={['GUIDANCE_TEACHER']}><GuidanceReports/></RoleGate>}/><Route path="rehberlik/ogrenciler/:id/rapor" element={<RoleGate allowed={['GUIDANCE_TEACHER']}><StudentGuidanceReport/></RoleGate>}/><Route path="rehberlik-onaylari" element={<RoleGate allowed={['SUPER_ADMIN']}><GuidanceApprovals/></RoleGate>}/><Route path="rehberligim" element={<RoleGate allowed={['STUDENT']}><StudentHub/></RoleGate>}/><Route path="pilot-basvurulari" element={<RoleGate allowed={['SUPER_ADMIN']}><PilotApplications/></RoleGate>}/><Route path="kazanim-videolari" element={<RoleGate allowed={['SUPER_ADMIN','TEACHER','GUIDANCE_TEACHER']}><OutcomeVideos/></RoleGate>}/><Route path="rehberlik-ozeti" element={<RoleGate allowed={['INSTITUTION_MANAGER']}><ManagerGuidanceSummary/></RoleGate>}/><Route path="rehberime-yaz" element={<RoleGate allowed={['STUDENT','PARENT','TEACHER']}><RehberimeYaz/></RoleGate>}/>
  <Route path="my-results" element={<RoleGate allowed={['STUDENT']}><StudentExamResults/></RoleGate>}/><Route path="student-report" element={<RoleGate allowed={['STUDENT']}><Reports/></RoleGate>}/><Route path="wrong-answers" element={<RoleGate allowed={['STUDENT']}><WrongAnswers/></RoleGate>}/><Route path="dejavu/cozum/:code" element={<RoleGate allowed={['STUDENT']}><DejavuSolution/></RoleGate>}/><Route path="evren/deneme" element={<RoleGate allowed={['STUDENT']}><FeatureGate feature="LEARNING_UNIVERSE"><NibiruExam/></FeatureGate></RoleGate>}/><Route path="evren" element={<RoleGate allowed={['STUDENT']}><FeatureGate feature="LEARNING_UNIVERSE"><UniverseHome/></FeatureGate></RoleGate>}/><Route path="evren/oyna" element={<RoleGate allowed={['STUDENT']}><FeatureGate feature="LEARNING_UNIVERSE"><UniversePlay/></FeatureGate></RoleGate>}/><Route path="evren/yaris" element={<RoleGate allowed={['STUDENT']}><FeatureGate feature="LEARNING_UNIVERSE"><ClassRacePlay/></FeatureGate></RoleGate>}/><Route path="evren-merkezi" element={<RoleGate allowed={['SUPER_ADMIN']}><UniverseCenter/></RoleGate>}/><Route path="evren-gorevleri" element={<RoleGate allowed={['SUPER_ADMIN','TEACHER','GUIDANCE_TEACHER']}><FeatureGate feature="LEARNING_UNIVERSE"><UniverseTasksStaff/></FeatureGate></RoleGate>}/><Route path="hikaye/:id" element={<RoleGate allowed={['STUDENT','SUPER_ADMIN','INSTITUTION_MANAGER','TEACHER','GUIDANCE_TEACHER']}><FeatureGate feature="LEARNING_UNIVERSE"><VideoStoryPlay/></FeatureGate></RoleGate>}/><Route path="karne" element={<RoleGate allowed={['STUDENT','PARENT','INSTITUTION_MANAGER','TEACHER','GUIDANCE_TEACHER']}><TermReport/></RoleGate>}/><Route path="karne/:studentId" element={<RoleGate allowed={['SUPER_ADMIN','INSTITUTION_MANAGER','TEACHER','GUIDANCE_TEACHER']}><TermReport/></RoleGate>}/><Route path="canli-kitaplar" element={<RoleGate allowed={['SUPER_ADMIN','INSTITUTION_MANAGER','TEACHER','GUIDANCE_TEACHER']}><FeatureGate feature="LEARNING_UNIVERSE"><LiveBooks/></FeatureGate></RoleGate>}/><Route path="kesif-lablar" element={<RoleGate allowed={['SUPER_ADMIN','INSTITUTION_MANAGER','TEACHER','GUIDANCE_TEACHER']}><FeatureGate feature="LEARNING_UNIVERSE"><KesifLabs/></FeatureGate></RoleGate>}/><Route path="oyunlar" element={<RoleGate allowed={['SUPER_ADMIN','INSTITUTION_MANAGER','TEACHER','GUIDANCE_TEACHER']}><FeatureGate feature="LEARNING_UNIVERSE"><GameLibrary/></FeatureGate></RoleGate>}/><Route path="canli-kitap/:id" element={<RoleGate allowed={['STUDENT','SUPER_ADMIN','INSTITUTION_MANAGER','TEACHER','GUIDANCE_TEACHER']}><FeatureGate feature="LEARNING_UNIVERSE"><LiveBookPlay/></FeatureGate></RoleGate>}/><Route path="video-hikayeler" element={<RoleGate allowed={['SUPER_ADMIN','INSTITUTION_MANAGER','TEACHER','GUIDANCE_TEACHER']}><FeatureGate feature="LEARNING_UNIVERSE"><VideoStories/></FeatureGate></RoleGate>}/><Route path="sinif-yarisi" element={<RoleGate allowed={['SUPER_ADMIN','INSTITUTION_MANAGER','TEACHER','GUIDANCE_TEACHER']}><FeatureGate feature="LEARNING_UNIVERSE"><ClassRaceBoard/></FeatureGate></RoleGate>}/><Route path="dejavu" element={<RoleGate allowed={['SUPER_ADMIN','TEACHER','GUIDANCE_TEACHER']}><DejavuStaff/></RoleGate>}/><Route path="kazanim-destek" element={<RoleGate allowed={['SUPER_ADMIN','INSTITUTION_MANAGER','TEACHER','GUIDANCE_TEACHER']}><OutcomeSupportQueue/></RoleGate>}/><Route path="kazanim-calismasi/:id" element={<RoleGate allowed={['STUDENT']}><NibiruOutcomeLoop/></RoleGate>}/><Route path="children" element={<RoleGate allowed={['PARENT']}><Children/></RoleGate>}/><Route path="weekly-summary" element={<RoleGate allowed={['PARENT']}><WeeklySummary/></RoleGate>}/>
  <Route path="transfers" element={<RoleGate allowed={['SUPER_ADMIN','INSTITUTION_MANAGER']}><Transfers/></RoleGate>}/><Route path="optical-design" element={<RoleGate allowed={['SUPER_ADMIN']}><OpticalDesign/></RoleGate>}/><Route path="optical-prepare" element={<RoleGate allowed={['SUPER_ADMIN']}><OpticalPrepare/></RoleGate>}/><Route path="calibration" element={<RoleGate allowed={['SUPER_ADMIN']}><Calibration/></RoleGate>}/><Route path="opticals" element={<RoleGate allowed={['SUPER_ADMIN','INSTITUTION_MANAGER']}><Opticals/></RoleGate>}/><Route path="bulk-operations" element={<RoleGate allowed={['SUPER_ADMIN']}><BulkOperations/></RoleGate>}/><Route path="demo-mode" element={<RoleGate allowed={['SUPER_ADMIN']}><DemoMode/></RoleGate>}/><Route path="scale" element={<RoleGate allowed={['SUPER_ADMIN']}><ScaleInfrastructure/></RoleGate>}/><Route path="feature-lab" element={<RoleGate allowed={['SUPER_ADMIN']}><FeatureLab/></RoleGate>}/>
  <Route path="quick-tests" element={<RoleGate allowed={['SUPER_ADMIN','INSTITUTION_MANAGER','TEACHER','GUIDANCE_TEACHER']}><QuickTests/></RoleGate>}/><Route path="quick-tests/:id" element={<RoleGate allowed={['SUPER_ADMIN','INSTITUTION_MANAGER','TEACHER','GUIDANCE_TEACHER']}><QuickTestEditor/></RoleGate>}/>
  <Route path="question-team" element={<RoleGate allowed={['SUPER_ADMIN']}><QuestionTeam/></RoleGate>}/><Route path="soru-onay" element={<RoleGate allowed={['SUPER_ADMIN']}><QuestionBulkApproval/></RoleGate>}/><Route path="content-center" element={<RoleGate allowed={['SUPER_ADMIN','INSTITUTION_MANAGER','TEACHER','GUIDANCE_TEACHER']}><ContentCenter/></RoleGate>}/><Route path="student-growth" element={<RoleGate allowed={['STUDENT']}><FeatureGate feature="LEARNING_GRAPH"><StudentGrowthCenter/></FeatureGate></RoleGate>}/><Route path="premium" element={<Navigate to="/" replace/>}/><Route path="enterprise" element={<RoleGate allowed={['SUPER_ADMIN']}><EnterpriseCenter/></RoleGate>}/><Route path="guidance-tests" element={<RoleGate allowed={['STUDENT','GUIDANCE_TEACHER']}><FeatureGate feature="GUIDANCE_TESTS"><GuidanceTests/></FeatureGate></RoleGate>}/><Route path="guidance-admin" element={<RoleGate allowed={['SUPER_ADMIN']}><GuidanceAdmin/></RoleGate>}/>
  <Route path="*" element={<Navigate to="/" replace/>}/></Route></Routes>
}

export default function App(){return <PageLoader routeKey="application"><AppContent/></PageLoader>}
