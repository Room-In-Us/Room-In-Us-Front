import './App.css';
import { lazy, type ReactElement } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import MainLayOut from '../widgets/MainLayOut';
import MainPage from '../pages/MainPage';
import DatePickerGlobalStyle from '../shared/styles/DatePickerGlobalStyle';
import useAuthSession from '../shared/hooks/useAuthSession';
import { isLoggingOut } from '../shared/auth/sessionState';

// 메인 말고는 들어갈 때 불러옴. 첫 화면 JS를 줄이려고 나눔 (#520)
const LoginPage = lazy(() => import('../pages/LoginPage'));
const GenrePage = lazy(() => import('../pages/GenrePage'));
const LocationPage = lazy(() => import('../pages/LocationPage'));
const SignupPage = lazy(() => import('../pages/SignupPage'));
const LevelPage = lazy(() => import('../pages/LevelPage'));
const AuthCallback = lazy(() => import('../features/auth/ui/AuthCallback'));
const AuthError = lazy(() => import('../features/auth/ui/AuthError'));
const SurveyPage = lazy(() => import('../pages/SurveyPage'));
const ThemeDetailPage = lazy(() => import('../pages/ThemeDetailPage'));
const MyPage = lazy(() => import('../pages/myPage/MyPage'));
const PreferencesPage = lazy(() => import('../pages/myPage/PreferencesPage'));
const ReservationsPage = lazy(() => import('../pages/myPage/ReservationsPage'));
const FavoritesPage = lazy(() => import('../pages/myPage/FavoritesPage'));
const ReviewsPage = lazy(() => import('../pages/myPage/ReviewsPage'));
const SerachPage = lazy(() => import('../pages/SerachPage'));
const ReviewDetailPage = lazy(() => import('../pages/ReviewDetailPage'));
const ReviewSharePage = lazy(() => import('../pages/ReviewSharePage'));
const NotFoundPage = lazy(() => import('../pages/NotFoundPage'));
const LoginRequiredPage = lazy(() => import('../pages/LoginRequiredPage'));
const TermsPage = lazy(() => import('../pages/TermsPage'));
const PrivacyPage = lazy(() => import('../pages/PrivacyPage'));
const LandingPage = lazy(() => import('../pages/LandingPage'));

function LegacyHomeRedirect() {
  const { search, hash, state } = useLocation();

  return <Navigate to={{ pathname: '/', search, hash }} state={state} replace />;
}

function App() {
  const isLoggedIn = useAuthSession();
  // 비로그인이면 404 대신 로그인 안내. 로그아웃 처리 중에는 보던 화면 유지 (#462)
  const memberOnly = (page: ReactElement) => (
    isLoggedIn === null ? <div>로딩 중…</div> : isLoggedIn || isLoggingOut() ? page : <LoginRequiredPage />
  );

  // 지도 스크립트는 GoogleMapComponent에서만 불러옴. 여기서 감싸면 스크립트가 막힐 때 전체 화면이 멈춤 (#432)
  return (
    <>
      <Routes>
        {/* 메인 레이아웃 적용 */}
        <Route element={<MainLayOut />}>
          {/* 랜딩 페이지 */}
          <Route path="/landing" element={<LandingPage />} />

          {/* 메인 페이지 */}
          <Route path="/" element={<MainPage />} />
          <Route path="/home" element={<LegacyHomeRedirect />} />

          {/* 로그인 페이지 */}
          <Route path="/login" element={<LoginPage />} />

          {/* 회원가입 페이지 */}
          <Route path="/signup" element={<SignupPage />} />

          {/* 소셜 로그인 콜백 페이지 */}
          <Route path="/auth/callback" element={<AuthCallback />} />

          {/* 소셜 로그인 에러 페이지 */}
          <Route path="/auth/error" element={<AuthError />} />

          {/* 위치 페이지 */}
          <Route path="/location" element={<LocationPage />} />

          {/* 숙련도 페이지 */}
          <Route path="/level" element={<LevelPage />} />

          {/* 장르 페이지 */}
          <Route path="/genre" element={<GenrePage />} />

          {/* 테마 상세 페이지 */}
          <Route path="/theme/:themeId" element={<ThemeDetailPage />} />

          {/* 후기 상세 페이지 */}
          <Route path="/theme/:themeId/review/:reviewId" element={<ReviewDetailPage />} />

          {/* 후기 공유 페이지 */}
          <Route path="/review/share" element={<ReviewSharePage />} />

          {/* 마이 페이지 */}
          <Route
            path="/mypage"
            element={memberOnly(<MyPage />)}
          />
          <Route
            path="/mypage/preferences"
            element={memberOnly(<PreferencesPage />)}
          />
          <Route
            path="/mypage/reservations"
            element={memberOnly(<ReservationsPage />)}
          />
          <Route
            path="/mypage/favorites"
            element={memberOnly(<FavoritesPage />)}
          />
          <Route
            path="/mypage/reviews"
            element={memberOnly(<ReviewsPage />)}
          />

          {/* 성향조사 페이지 */}
          <Route path="/survey" element={<SurveyPage />} />

          {/* 전체 검색 페이지 */}
          <Route path="/search" element={<SerachPage />} />

          {/* 이용약관 및 개인정보 처리방침 페이지 */}
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />

          {/* 404 Not Found 페이지 */}
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>

      {/* 데이터 피커 전역 스타일 */}
      <DatePickerGlobalStyle />
    </>
  );
}

export default App;
