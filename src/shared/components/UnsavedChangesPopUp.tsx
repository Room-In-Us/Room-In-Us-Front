import PopUpModal from './PopUpModal';
import type useUnsavedChangesGuard from '../hooks/useUnsavedChangesGuard';

// 저장하지 않고 나갈 때 묻는 확인창 (#551)
export default function UnsavedChangesPopUp({ guard }: { guard: ReturnType<typeof useUnsavedChangesGuard> }) {
  return (
    <PopUpModal
      isOpen={guard.confirmOpen}
      title="저장 확인"
      message="저장하지 않고 나갈까요?"
      subMessage="입력한 내용이 사라져요"
      confirmText="나가기"
      cancelText="계속 작성"
      onConfirm={guard.leave}
      onCancel={guard.stay}
    />
  );
}
