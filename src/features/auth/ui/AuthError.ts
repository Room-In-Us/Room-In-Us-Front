import { track } from '../../../shared/utils/analytics';
import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";

function AuthError() {
  const navigate = useNavigate();
  const hasRun = useRef(false); // useRef를 이용한 플래그 변수

  useEffect(() => {
    if (!hasRun.current) {
      track('login_fail');
      hasRun.current = true; // 첫 실행 후 플래그 변경
      alert("에러가 발생하였습니다.");
      // 기록을 바꿔야 뒤로 가기에 알림이 다시 뜨지 않음 (#462)
      navigate('/login', { replace: true });
    }
  }, [navigate]);

  return null;
}

export default AuthError;
