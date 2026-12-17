import { useNavigate } from 'react-router-dom';
import PopUpModal from '../shared/components/PopUpModal';
import { rememberLoginReturnPath } from '../shared/utils/loginReturnPath';

// 비로그인·세션 만료로 마이페이지에 들어오면 404 대신 로그인 안내 (#462)
function LoginRequiredPage() {
  const navigate = useNavigate();

  return (
    <PopUpModal
      isOpen
      message="로그인 후 사용할 수 있는 기능입니다."
      subMessage="로그인하시겠습니까?"
      confirmText="확인"
      cancelText="취소"
      onConfirm={() => { rememberLoginReturnPath(); navigate('/login', { replace: true }); }}
      onCancel={() => navigate('/', { replace: true })}
    />
  );
}

export default LoginRequiredPage;
