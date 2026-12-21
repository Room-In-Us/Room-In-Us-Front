import { Component, Suspense, useLayoutEffect, type ReactNode } from 'react';
import { Outlet, useLocation, useMatch } from 'react-router-dom';
import { useSetRecoilState } from 'recoil';
import { reviewModalState } from '../features/themeDetail/model/reviewAtom';
import { userInfoModalState } from '../features/auth/model/authAtom';
import Header from '../shared/components/Header';
import Footer from '../shared/components/Footer';
import styled from 'styled-components';
import useDevice from '../shared/hooks/useDevice';
import Loading from '../shared/components/Loading';
import PopUpModal from '../shared/components/PopUpModal';

// 페이지를 못 그리면(새로고침해도 JS를 못 받는 등) 흰 화면 대신 헤더는 두고 안내 창을 띄운다 (#530). 다른 주소로 가면 원래대로
class PageErrorBoundary extends Component<{ pathname: string; children: ReactNode }, { failed: boolean; pathname: string }> {
  state = { failed: false, pathname: this.props.pathname };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  static getDerivedStateFromProps(props: { pathname: string }, state: { pathname: string }) {
    return props.pathname === state.pathname ? null : { failed: false, pathname: props.pathname };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <PopUpModal
        isOpen
        title="페이지 불러오기 실패"
        message="페이지를 불러오지 못했습니다."
        subMessage="잠시 후 다시 시도해 주세요."
        confirmText="다시 시도"
        cancelText="홈으로"
        onConfirm={() => window.location.reload()}
        onCancel={() => window.location.assign('/')}
      />
    );
  }
}

function MainLayOut() {
  const location = useLocation();
  const { isMobile } = useDevice();
  const authPages = ['/login', '/signup', '/survey'];
  const isAuthPage = authPages.includes(location.pathname);
  const termsPages = ['/terms', '/privacy'];
  const isTermsPage = termsPages.includes(location.pathname);
  const isLandingPage = useMatch('/landing') !== null;
  const setReviewModalOpen = useSetRecoilState(reviewModalState);
  const setUserInfoModalOpen = useSetRecoilState(userInfoModalState);

  // 후기 모달을 연 채 뒤로가기 등으로 페이지를 벗어나면 다음 페이지에 빈 모달이 뜨지 않게 닫는다 (#449)
  // 후기 작성자 정보 모달도 같이 닫는다. 안 닫으면 다음에 여는 테마 상세에 그대로 뜸 (#540)
  useLayoutEffect(() => {
    setReviewModalOpen(false);
    setUserInfoModalOpen(false);
  }, [location.pathname, setReviewModalOpen, setUserInfoModalOpen]);

  return (
    <MainWrapper>
      {!(isAuthPage && !isMobile) && !isTermsPage && <Header />}
      <ContentWrapper $hasMarginBottom={isAuthPage || isLandingPage}>
        {/* 페이지 JS를 받는 동안 헤더·푸터는 그대로 두고 가운데만 로딩 표시 (#520) */}
        <PageErrorBoundary pathname={location.pathname}>
          {/* 고정 헤더에 가리지 않게 헤더 높이만큼 내려서 그림 (#530) */}
          <Suspense fallback={<PageLoading><Loading /></PageLoading>}>
            <Outlet />
          </Suspense>
        </PageErrorBoundary>
      </ContentWrapper>
      {!isMobile && !isTermsPage && !isLandingPage && <Footer />}
    </MainWrapper>
  );
}

export default MainLayOut;

// CSS
const MainWrapper = styled.div`
  display: flex;
  flex-direction: column;
  min-height: 100vh;
`;

const ContentWrapper = styled.div<{ $hasMarginBottom: boolean }>`
  margin-bottom: ${({ $hasMarginBottom }) => ($hasMarginBottom ? '0' : '3rem')};
  flex-grow: 1;
`;

const PageLoading = styled.div`
  margin-top: 5.625rem; // 헤더높이
`;
