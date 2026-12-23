import styled from 'styled-components';
import LevelTabSection from '../features/level/ui/LevelTabSection';
import LevelContentSection from '../features/level/ui/LevelContentSection';
import useFreshFilterOnEntry from '../shared/components/filter/useFreshFilterOnEntry';
import { levelFilterState } from '../features/level/model/levelAtom';

export default function LevelPage() {
  const filterReady = useFreshFilterOnEntry(levelFilterState);

  return (
    <Wrapper>
      <LevelTabSection />
      {filterReady && <LevelContentSection />}
    </Wrapper>
  );
};

const Wrapper = styled.div`
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  margin-top: 5.625rem;
  gap: 2.5rem;

  @media (max-width: 768px) {
    gap: 1.25rem;
  }
`;