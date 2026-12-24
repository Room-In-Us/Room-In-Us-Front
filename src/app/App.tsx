import './App.css';
import { lazy, type ReactElement } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import MainLayOut from '../widgets/MainLayOut';
import MainPage from '../pages/MainPage';
import Loading from '../shared/components/Loading';
import DatePickerGlobalStyle from '../shared/styles/DatePickerGlobalStyle';
import useAuthSession from '../shared/hooks/useAuthSession';
import { isLoggingOut } from '../shared/auth/sessionState';
import { reloadOnChunkError } from '../shared/utils/chunkReload';

// 메인 말고는 들어갈 때 불러옴. 첫 화면 JS를 줄이려고 나눔 (#520). 배포로 파일이 바뀌어 못 받으면 한 번 새로고침 (#530)
const LoginPage = lazy(() => reloadOnChunkError(import('../pages/LoginPage')));
const GenrePage = lazy(() => reloadOnChunkError(import('../pages/GenrePage')));
const LocationPage = lazy(() => reloadOnChunkError(import('../pages/LocationPage')));
const SignupPage = lazy(() => reloadOnChunkError(import('../pages/SignupPage')));
const LevelPage = lazy(() => reloadOnChunkError(import('../pages/LevelPage')));
const AuthCallback = lazy(() => reloadOnChunkError(import('../features/auth/ui/AuthCallback')));
const AuthError = lazy(() => reloadOnChunkError(import('../features/auth/ui/AuthError')));
const SurveyPage = lazy(() => reloadOnChunkError(import('../pages/SurveyPage')));
const ThemeDetailPage = lazy(() => reloadOnChunkError(import('../pages/ThemeDetailPage')));
const MyPage = lazy(() => reloadOnChunkError(import('../pages/myPage/MyPage')));
const PreferencesPage = lazy(() => reloadOnChunkError(import('../pages/myPage/PreferencesPage')));
const ReservationsPage = lazy(() => reloadOnChunkError(import('../pages/myPage/ReservationsPage')));
const FavoritesPage = lazy(() => reloadOnChunkError(import('../pages/myPage/FavoritesPage')));
const ReviewsPage = lazy(() => reloadOnChunkError(import('../pages/myPage/ReviewsPage')));
const SerachPage = lazy(() => reloadOnChunkError(import('../pages/SerachPage')));
const ReviewDetailPage = lazy(() => reloadOnChunkError(import('../pages/ReviewDetailPage')));
const ReviewSharePage = lazy(() => reloadOnChunkError(import('../pages/ReviewSharePage')));
const NotFoundPage = lazy(() => reloadOnChunkError(import('../pages/NotFoundPage')));
const LoginRequiredPage = lazy(() => reloadOnChunkError(import('../pages/LoginRequiredPage')));
const TermsPage = lazy(() => reloadOnChunkError(import('../pages/TermsPage')));
const PrivacyPage = lazy(() => reloadOnChunkError(import('../pages/PrivacyPage')));
const LandingPage = lazy(() => reloadOnChunkError(import('../pages/LandingPage')));

function LegacyHomeRedirect() {
  const { search, hash, state } = useLocation();

  return <Navigate to={{ pathname: '/', search, hash }} state={state} replace />;
}

function App() {
  const isLoggedIn = useAuthSession();
  // 비로그인이면 404 대신 로그인 안내. 로그아웃 처리 중에는 보던 화면 유지 (#462)
  // 확인 중엔 화면 전환 로딩과 같은 표시, 헤더 높이만큼 내림 (#610)
  const memberOnly = (page: ReactElement) => (
    isLoggedIn === null ? <div style={{ marginTop: '5.625rem' }}><Loading /></div> : isLoggedIn || isLoggingOut() ? page : <LoginRequiredPage />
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

          {/* 성향조사 페이지. 비로그인이면 끝까지 채워도 제출이 실패하므로 로그인 안내 (#651) */}
          <Route path="/survey" element={memberOnly(<SurveyPage />)} />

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
