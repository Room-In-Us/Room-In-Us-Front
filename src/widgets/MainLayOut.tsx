import { Suspense, useLayoutEffect } from 'react';
import { Outlet, useLocation, useMatch } from 'react-router-dom';
import { useSetRecoilState } from 'recoil';
import { reviewModalState } from '../features/themeDetail/model/reviewAtom';
import Header from '../shared/components/Header';
import Footer from '../shared/components/Footer';
import styled from 'styled-components';
import useDevice from '../shared/hooks/useDevice';
import Loading from '../shared/components/Loading';

function MainLayOut() {
  const location = useLocation();
  const { isMobile } = useDevice();
  const authPages = ['/login', '/signup', '/survey'];
  const isAuthPage = authPages.includes(location.pathname);
  const termsPages = ['/terms', '/privacy'];
  const isTermsPage = termsPages.includes(location.pathname);
  const isLandingPage = useMatch('/landing') !== null;
  const setReviewModalOpen = useSetRecoilState(reviewModalState);

  // 후기 모달을 연 채 뒤로가기 등으로 페이지를 벗어나면 다음 페이지에 빈 모달이 뜨지 않게 닫는다 (#449)
  useLayoutEffect(() => {
    setReviewModalOpen(false);
  }, [location.pathname, setReviewModalOpen]);

  return (
    <MainWrapper>
      {!(isAuthPage && !isMobile) && !isTermsPage && <Header />}
      <ContentWrapper $hasMarginBottom={isAuthPage || isLandingPage}>
        {/* 페이지 JS를 받는 동안 헤더·푸터는 그대로 두고 가운데만 로딩 표시 (#520) */}
        <Suspense fallback={<Loading />}>
          <Outlet />
        </Suspense>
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
