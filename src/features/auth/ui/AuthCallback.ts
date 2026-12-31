import { useEffect, useLayoutEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { checkAuthSession } from '../../../shared/auth/authSession';
import { pushLoginSuccessUserId } from '../../../shared/utils/analytics';
import { takeLoginReturnPath } from '../../../shared/utils/loginReturnPath';

const AuthCallback = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const userCode = searchParams.get('userCode'); // URL에서 유저코드 추출
  const accessToken = searchParams.get('accessToken'); // URL에서 토큰 추출
  const mountedCallback = useRef(false);
  const callbackGeneration = useRef(0);

  useLayoutEffect(() => {
    mountedCallback.current = true;
    callbackGeneration.current += 1;
    return () => {
      mountedCallback.current = false;
      callbackGeneration.current += 1;
    };
  }, [userCode, accessToken, navigate]);

  useEffect(() => {
    const generation = callbackGeneration.current;
    let active = true;
    const handleAuthCallback = async () => {
      const isCurrent = () => active && mountedCallback.current && callbackGeneration.current === generation;
      if (!isCurrent()) return;
      if (userCode) {
        localStorage.setItem('userCode', userCode);
        // URL 정리
        window.history.replaceState(window.history.state, document.title, window.location.pathname);
        navigate('/signup', { replace: true });
        return;
      }

      if (accessToken) {
        localStorage.setItem('accessToken', accessToken);

        try {
          const memberInfo = await checkAuthSession({ force: true });
          if (!isCurrent() || !memberInfo) return;
          pushLoginSuccessUserId(memberInfo.memberId);
        } catch (error) {
          if (!isCurrent()) return;
          console.error('로그인 사용자 정보 조회 실패:', error);
        }

        // URL 정리
        window.history.replaceState(window.history.state, document.title, window.location.pathname);
        // 로그인 안내에서 왔으면 보던 화면으로. 콜백은 기록에 남기지 않음 (#462)
        navigate(takeLoginReturnPath(), { replace: true });
        return;
      }

      // 로그인 값 없이 들어오면 빈 화면에 머물지 않게 홈으로 (#425)
      navigate('/', { replace: true });
    };

    handleAuthCallback();
    return () => { active = false; };
  }, [userCode, accessToken, navigate]);

  return null;
};

export default AuthCallback;
