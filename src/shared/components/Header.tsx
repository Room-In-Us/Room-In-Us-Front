import styled from 'styled-components';
import { useState, useEffect, useRef } from 'react';
import type { ReactElement } from 'react';
import { Link, useNavigate, useLocation, useMatch } from 'react-router-dom';
import useDevice from '../../shared/hooks/useDevice';
import useBodyScrollLock from '../../shared/hooks/useBodyScrollLock';
import MenuIcon from '../../shared/assets/icons/common/menuIcon.svg?react';
import LogoIcon from '../../shared/assets/icons/common/logo.svg?react';
import LoginIcon from '../../shared/assets/icons/common/loginIcon.svg?react';
import ProfileIcon from '../../shared/assets/icons/common/profileIcon.svg?react';
import SearchInput from './SearchInput';
import HeaderProfileModal from './HeaderProfileModal';
import TextLogo from '../assets/icons/common/textLogo.svg?react';
import InstagramIcon from '../assets/icons/common/instagramIcon.svg?react';
import EmailIcon from '../assets/icons/common/emailIcon.svg?react';
import InquiryIcon from '../assets/icons/common/inquiryIcon.svg?react';
import { postLogoutAPI } from '../../features/auth/api/authAPI';
import useAuthSession from '../hooks/useAuthSession';
import { clearTrackedUserId, navigateAfterAnalytics, track } from '../utils/analytics';
import { clearAuthSession } from '../auth/authSession';
import { clearLoginReturnPath } from '../utils/loginReturnPath';
import { getAuthSessionGeneration, invalidateAuthSession, isAuthSessionCurrent } from '../auth/sessionState';
import { pressable } from '../utils/pressable';

type HeaderProps = Record<string, never>;
type DeviceProps = { $isDesktop: boolean; $isTablet: boolean };
type ActiveProps = { $isActive: boolean };

function Header(props: HeaderProps): ReactElement;
function Header() {
  // navigate, location
  const navigate = useNavigate();
  const location = useLocation();

  // state 관리
  const [isVisibleProfile, setIsVisibleProfile] = useState(false);
  const [isVisibleMenu, setIsVisibleMenu] = useState(false);
  useBodyScrollLock(isVisibleMenu); // 햄버거 메뉴가 열린 동안 뒤 화면 스크롤 잠금 (#501)
  const [hasScrolled, setHasScrolled] = useState(false);
  const [isScrolledBeyond, setIsScrolledBeyond] = useState(false);
  const [headerKeyword, setHeaderKeyword] = useState('');

  // 토큰 호출
  const isLoggedIn = useAuthSession();

  // 페이지 이동
  const handleNavigation = (path: string, menuName?: string) => {
    if (menuName) track('click_header_menu', { menu_name: menuName });
    if (path === '/login') clearLoginReturnPath(); // 헤더에서 직접 로그인하면 예전 복귀 경로 대신 홈으로 (#539)
    navigate(path);
    setIsVisibleMenu(false);
  };

  // 검색 함수
  const handleHeaderSearch = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    navigate('/search', { state: { keyword: trimmed } });
    setIsVisibleMenu(false);
  };

  // 반응형 함수
  const { isDesktop, isTablet, isMobile } = useDevice();

  // 로고 색상 변경을 위한 페이지 정리
  const authPages = ['/login', '/signup', '/survey'];
  const isAuthPage = authPages.includes(location.pathname);
  const isHomePage = location.pathname === '/';
  const isLandingPage = useMatch('/landing') !== null;

  // 메뉴 열고 닫기
  const handleMenu = () => {
    setIsVisibleMenu(!isVisibleMenu);
  };

  // 화면 크기가 변경 시 메뉴를 닫기
  useEffect(() => {
    if (!isMobile) {
      setIsVisibleMenu(false);
    }
  }, [isMobile, isTablet, isDesktop]);

  // 프로필 모달 참조를 위한 ref
  const profileRef = useRef<HTMLDivElement>(null);

  // 프로필 모달 외부 클릭·ESC 시 닫기
  useEffect(() => {
    if (!isVisibleProfile) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(event.target as Node | null)) {
        setIsVisibleProfile(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsVisibleProfile(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isVisibleProfile]);

  // 페이지 이동 시(뒤로가기 포함) 프로필 모달·햄버거 메뉴 닫기. 메뉴가 남으면 스크롤 잠금도 남음 (#585)
  useEffect(() => {
    setIsVisibleProfile(false);
    setIsVisibleMenu(false);
  }, [location.pathname]);

  // 스크롤 이벤트 핸들러
  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY;
      setHasScrolled(scrollY > 10);
      setIsScrolledBeyond(
        isMobile && ((isHomePage && scrollY > 350) || (isLandingPage && scrollY > 600)),
      ); // 히어로 영역 벗어나면 true
    };

    window.addEventListener('scroll', handleScroll);
    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, [isHomePage, isLandingPage, isMobile]);

  // 로그아웃 함수
  const handleLogout = async () => {
    invalidateAuthSession('logout');
    clearLoginReturnPath();
    const generation = getAuthSessionGeneration();
    try {
      // 서버 로그아웃
      await postLogoutAPI();
    } catch (error) {
      console.error('로그아웃 API 요청 실패:', error);
    } finally {
      if (isAuthSessionCurrent(generation)) {
        // 프론트 토큰 정리
        clearAuthSession();
        clearTrackedUserId();
        const redirectGeneration = getAuthSessionGeneration();
        alert('로그아웃 되었습니다.');
        navigateAfterAnalytics(() => {
          if (isAuthSessionCurrent(redirectGeneration)) window.location.replace('/login');
        });
      }
    }
  };

  return (
    <>
      {/* PC, 태블릿 버전 */}
      {(isDesktop || isTablet) && (
        <HeaderWrapper $hasScrolled={hasScrolled} $isLocation={location.pathname === '/location'}>
          <SectionWrapper>
            <LogoLink to="/" aria-label="홈으로 이동">
              <LogoIcon aria-hidden="true" focusable="false" />
            </LogoLink>
            <ButtonWrapper $isDesktop={isDesktop} $isTablet={isTablet}>
              <StyledButton
                type="button"
                onClick={() => handleNavigation('/', '홈 피드')}
                $isActive={isHomePage}
                $isDesktop={isDesktop}
                $isTablet={isTablet}
              >
                홈 피드
              </StyledButton>
              <StyledButton
                type="button"
                onClick={() => handleNavigation('/location', '지역 검색')}
                $isActive={location.pathname === '/location'}
                $isDesktop={isDesktop}
                $isTablet={isTablet}
              >
                지역 검색
              </StyledButton>
              <StyledButton
                type="button"
                onClick={() => handleNavigation('/level', '숙련도 검색')}
                $isActive={location.pathname === '/level'}
                $isDesktop={isDesktop}
                $isTablet={isTablet}
              >
                숙련도 검색
              </StyledButton>
              <StyledButton
                type="button"
                onClick={() => handleNavigation('/genre', '장르 검색')}
                $isActive={location.pathname === '/genre'}
                $isDesktop={isDesktop}
                $isTablet={isTablet}
              >
                장르 검색
              </StyledButton>
            </ButtonWrapper>
          </SectionWrapper>
          <SectionWrapper>
            {/* 검색 */}
            <SearchInputWrapper>
              {location.pathname !== '/search' && (
                <SearchInput
                  type="header"
                  keyword={headerKeyword}
                  setKeyword={setHeaderKeyword}
                  onSearch={handleHeaderSearch}
                />
              )}
            </SearchInputWrapper>
            {/* 로그인, 프로필. 로그인 확인 중(null)엔 둘 다 숨김 (#610) */}
            {isLoggedIn ? (
              <ProfileWrapper ref={profileRef}>
                <CircleButton
                  type="button"
                  aria-label="프로필 메뉴"
                  aria-expanded={isVisibleProfile}
                  onClick={() => setIsVisibleProfile(!isVisibleProfile)}
                >
                  <StyledProfileIcon />
                </CircleButton>
                <HeaderProfileModal visible={isVisibleProfile} />
              </ProfileWrapper>
            ) : isLoggedIn === false && (
              <CircleButton type="button" aria-label="로그인" onClick={() => handleNavigation('/login')}>
                <StyledLoginIcon />
              </CircleButton>
            )}
          </SectionWrapper>
        </HeaderWrapper>
      )}

      {/* 모바일 버전 */}
      {isMobile && (
        <>
          <MobileHeaderWrapper $hasScrolled={hasScrolled}>
            <LogoLink
              to="/"
              aria-label="홈으로 이동"
              onClick={() => setIsVisibleMenu(false)}
              $hasHero={isHomePage || isLandingPage}
              $isScrolledBeyond={isScrolledBeyond}
              $isAuthPage={isAuthPage}
            >
              <LogoIcon aria-hidden="true" focusable="false" />
            </LogoLink>
            <MenuButton type="button" aria-label="메뉴" aria-expanded={isVisibleMenu} onClick={() => handleMenu()}>
              <StyledMenuIcon aria-hidden="true" focusable="false" $isAuthPage={isAuthPage} />
            </MenuButton>
          </MobileHeaderWrapper>

          {/* 메뉴 바깥을 누르면 메뉴만 닫히도록 덮는 투명 레이어 */}
          {isVisibleMenu && <MenuBackdrop onClick={() => setIsVisibleMenu(false)} />}

          {/* 메뉴바 */}
          <MenuWrapper $isVisible={isVisibleMenu}>
            <MenuTopWrapper>
              <MobileSearchInputWrapper>
                <SearchInput
                  type="header-mobile"
                  keyword={headerKeyword}
                  setKeyword={setHeaderKeyword}
                  onSearch={handleHeaderSearch}
                />
              </MobileSearchInputWrapper>
              <MobileButtonWrapper>
                <MobileButton type="button" onClick={() => handleNavigation('/', '홈 피드')} $isActive={isHomePage}>
                  홈 피드
                </MobileButton>
                <MobileButton
                  type="button"
                  onClick={() => handleNavigation('/location', '지역 검색')}
                  $isActive={location.pathname === '/location'}
                >
                  지역 검색
                </MobileButton>
                <MobileButton type="button" onClick={() => handleNavigation('/level', '숙련도 검색')} $isActive={location.pathname === '/level'}>
                  숙련도 검색
                </MobileButton>
                <MobileButton type="button" onClick={() => handleNavigation('/genre', '장르 검색')} $isActive={location.pathname === '/genre'}>
                  장르 검색
                </MobileButton>
              </MobileButtonWrapper>
              <ProfileButtonWrapper>
                {isLoggedIn ? (
                  <>
                    <ProfileButton type="button" onClick={() => handleNavigation('/mypage')}>마이페이지</ProfileButton>
                    <ProfileButton type="button" onClick={handleLogout}>로그아웃</ProfileButton>
                  </>
                ) : isLoggedIn === false && (
                  <ProfileButton type="button" onClick={() => handleNavigation('/login')}>로그인</ProfileButton>
                )}
              </ProfileButtonWrapper>
            </MenuTopWrapper>
            <MenuBottomWrapper>
              <StyledTextLogo />
              <IconWrapper>
                <StyledInstagramIcon {...pressable} aria-label="인스타그램"
                  onClick={() => window.open('https://www.instagram.com/room.in.us_official/', '_blank')}
                />
                <StyledEmailIcon {...pressable} aria-label="이메일 문의" onClick={() => window.open('mailto:roominus.official@gmail.com')} />
              </IconWrapper>
              <LegalNoticesText {...pressable} onClick={() => window.open('/terms', '_blank', 'width=600,height=800')}>
                이용약관
              </LegalNoticesText>
              <LegalNoticesText {...pressable} onClick={() => window.open('/privacy', '_blank', 'width=600,height=800')}>
                개인정보 처리방침
              </LegalNoticesText>
              <InquiryButton {...pressable}
                onClick={() => window.open('https://www.notion.so/2da2f8c6055280bf9b9cee64427d1468?pvs=106', '_blank')}
              >
                <StyledInquiryIcon />
                문의하기
              </InquiryButton>
            </MenuBottomWrapper>
          </MenuWrapper>
        </>
      )}
    </>
  );
}

export default Header;

// CSS
const HeaderWrapper = styled.div<{ $hasScrolled: boolean; $isLocation: boolean }>`
  padding: 0 3.75rem;
  box-sizing: border-box;
  width: 100%;
  height: 5.625rem;
  position: fixed;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1.25rem;
  z-index: 1900;
  background: ${({ $isLocation, $hasScrolled }) =>
    $isLocation ? '#E7E8ED' : $hasScrolled ? 'rgba(255, 255, 255, 0.3)' : 'transparent'};
  backdrop-filter: ${({ $isLocation, $hasScrolled }) => ($isLocation ? 'none' : $hasScrolled ? 'blur(15px)' : 'none')};
  transition: all 0.3s ease-in-out;

  /* 좁은 태블릿에선 여백을 줄여 검색칸 입력 폭 확보 (#610) */
  @media (max-width: 900px) {
    padding: 0 1.25rem;
  }
`;

const SectionWrapper = styled.div`
  width: 100%;
  display: flex;
  align-items: center;
`;

const LogoLink = styled(Link)<{ $hasHero?: boolean; $isScrolledBeyond?: boolean; $isAuthPage?: boolean }>`
  display: inline-flex;
  margin-right: 0.9375rem;
  width: 3.75rem;

  svg {
    width: 100%;
    transition: all 0.3s ease-in-out;
  }

  @media (max-width: 768px) {
    width: 2.5rem;
    path#Vector_2 {
      fill: ${({ $hasHero, $isScrolledBeyond, $isAuthPage }) =>
        $isAuthPage || ($hasHero && !$isScrolledBeyond) ? '#E8EAFF' : '#718FF2'};
    }
  }
`;

const ButtonWrapper = styled.div<DeviceProps>`
  border-radius: 1.40625rem;
  padding: 0 0.5625rem;
  box-sizing: border-box;
  width: ${(props) => (props.$isDesktop ? '34.6875rem' : '26.25rem')};
  height: 2.8125rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #fff;
`;

const StyledButton = styled.button<DeviceProps & ActiveProps>`
  border: 0;
  padding: 0;
  background: none;
  border-radius: 1.40625rem;
  width: ${(props) => (props.$isDesktop ? '7.5rem' : '5.625rem')};
  height: 1.875rem;
  display: flex;
  justify-content: center;
  align-items: center;
  background-color: ${({ $isActive }) => ($isActive ? '#E8EAFF' : 'transparent')};
  color: ${({ $isActive }) => ($isActive ? '#6680DF' : '#515467')};
  font-family: 'Pretendard-Medium';
  font-size: 0.875rem;
  cursor: pointer;
  transition: all 0.2s ease;
  &:hover {
    background-color: #e7e8ed;
    font-weight: 700;
  }
`;

const SearchInputWrapper = styled.div`
  margin-right: 1.25rem;
  width: 100%;
  display: flex;
  justify-content: end;
`;

const ProfileWrapper = styled.div`
  display: flex;
  flex-direction: column;
`;

const CircleButton = styled.button`
  border: 0;
  padding: 0;
  background: none;
  border-radius: 30px;
  width: 2.8125rem;
  height: 2.8125rem;
  display: flex;
  justify-content: center;
  align-items: center;
  flex-shrink: 0;
  background-color: #f9f9fb;
  cursor: pointer;
  &:hover {
    background: linear-gradient(282deg, #5b6acc 0%, #718ff2 100%);
  }
  &:hover svg {
    fill: #f9f9fb;
  }
`;

const StyledLoginIcon = styled(LoginIcon)`
  width: 1.40625rem;
`;
const StyledProfileIcon = styled(ProfileIcon)`
  width: 1.40625rem;
`;

// 모바일 반응형
const MobileHeaderWrapper = styled.div<{ $hasScrolled: boolean }>`
  padding: 0 1.25rem;
  box-sizing: border-box;
  width: 100%;
  height: 4.375rem;
  position: fixed;
  display: flex;
  justify-content: space-between;
  align-items: center;
  z-index: 3000;
  background: ${({ $hasScrolled }) => ($hasScrolled ? 'rgba(255, 255, 255, 0.3)' : 'transparent')};
  backdrop-filter: ${({ $hasScrolled }) => ($hasScrolled ? 'blur(15px)' : 'none')};
  transition: all 0.3s ease-in-out;
`;

const MenuButton = styled.button`
  border: 0;
  padding: 0;
  display: flex;
  background: none;
  cursor: pointer;

  /* 보이는 크기는 그대로 두고 누르는 영역만 넓힘 */
  position: relative;
  &::after {
    content: '';
    position: absolute;
    inset: -10px;
  }
`;

const StyledMenuIcon = styled(MenuIcon)<{ $isAuthPage: boolean }>`
  width: 1.5625rem;
  height: 1.5625rem;
  /* 인증 화면(보라 배경)에선 로고와 같은 색 (#610) */
  path {
    fill: ${({ $isAuthPage }) => ($isAuthPage ? '#E8EAFF' : '#5B6ACC')};
  }
`;

const MenuBackdrop = styled.div`
  position: fixed;
  inset: 0;
  z-index: 3000;
`;

const MenuWrapper = styled.div<{ $isVisible: boolean }>`
  padding: 1.25rem;
  box-sizing: border-box;
  width: 15rem;
  height: 100vh;
  position: fixed;
  top: 0;
  left: 0;
  z-index: 100;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  background: var(--RIU_Primary-Gradient-03, linear-gradient(180deg, #e7e8ed 53.14%, #334eab 100%));
  backdrop-filter: blur(15px);
  overflow-y: auto;
  transform: ${({ $isVisible }) => ($isVisible ? 'translateX(0)' : 'translateX(-100%)')};
  visibility: ${({ $isVisible }) => ($isVisible ? 'visible' : 'hidden')};
  transition:
    transform 0.3s ease,
    visibility 0.3s;
  z-index: 3000;
`;

const MenuTopWrapper = styled.div`
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
`;

const MobileSearchInputWrapper = styled.div`
  display: flex;
  justify-content: center;

  div {
    width: 100%;
    height: 1.875rem;
  }
  svg {
    width: 0.9375rem;
  }
  /* 검색 버튼: 보이는 크기는 그대로 두고 누르는 영역만 넓힘 (오른쪽 입력칸에 닿지 않게) */
  button {
    position: relative;
  }
  button::after {
    content: '';
    position: absolute;
    inset: -9px -6px -9px -11px;
  }
`;

const MobileButtonWrapper = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.625rem;
`;

const MobileButton = styled.button<ActiveProps>`
  border: 0;
  border-bottom: 1px solid var(--RIU_Primary-200, #6680df);
  padding: 0.75rem 1.25rem;
  box-sizing: border-box;
  width: 100%;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: flex-start;
  gap: 0.75rem;
  align-self: stretch;
  background: none;
  color: ${({ $isActive }) => ($isActive ? '#303281' : '#515DBA')};
  font-family: 'Pretendard-Medium';
  font-size: 0.875rem;
  line-height: 150%;
  cursor: pointer;
  &:hover {
    transform: translateX(0.25rem);
  }
  transition: all 0.3s ease;
`;

const ProfileButtonWrapper = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 1.125rem;
`;

const ProfileButton = styled.button`
  border: 0;
  padding: 0;
  background: none;
  color: var(--RIU_Primary-700, #1b1c5c);
  text-align: center;
  font-family: 'Pretendard-Bold';
  font-size: 0.75rem;
  line-height: 150%;
  text-decoration-line: underline;
  text-decoration-style: solid;
  text-decoration-skip-ink: none;
  text-decoration-thickness: auto;
  text-underline-offset: auto;
  text-underline-position: from-font;
  cursor: pointer;
`;

const MenuBottomWrapper = styled.div`
  display: flex;
  flex-direction: column;
`;

const StyledTextLogo = styled(TextLogo)`
  width: 8.75rem;
  height: 3.78125rem;
  fill: #4648a7;
  line {
    stroke: #4648a7;
  }
`;

const IconWrapper = styled.div`
  margin: 0.875rem 0;
  display: flex;
  gap: 0.5625rem;
`;

const StyledInstagramIcon = styled(InstagramIcon)`
  width: 1.25rem;
  color: #4648a7;
  cursor: pointer;
`;
const StyledEmailIcon = styled(EmailIcon)`
  width: 1.25rem;
  color: #4648a7;
  cursor: pointer;
`;

const LegalNoticesText = styled.p`
  margin: 0 0 0.625rem 0;
  width: fit-content;
  color: var(--RIU_Primary-0, #e8eaff);
  font-family: 'Pretendard-Bold';
  font-size: 0.625rem;
  line-height: 150%;
  cursor: pointer;
`;

const InquiryButton = styled.div`
  border-radius: 0.625rem;
  width: 4.625rem;
  height: 1.6875rem;
  background: var(--RIU_Primary-80, #8da3ff);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.25rem;
  color: var(--RIU_Primary-0, #e8eaff);
  font-family: 'Pretendard-Bold';
  font-size: 0.625rem;
  line-height: 150%;
  cursor: pointer;
`;

const StyledInquiryIcon = styled(InquiryIcon)`
  width: 0.9375rem;
`;
