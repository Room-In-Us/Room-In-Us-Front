import Line1 from "../assets/icons/location/stationLine/line1.svg";
import Line2 from "../assets/icons/location/stationLine/line2.svg";
import Line3 from "../assets/icons/location/stationLine/line3.svg";
import Line4 from "../assets/icons/location/stationLine/line4.svg";
import Line5 from "../assets/icons/location/stationLine/line5.svg";
import Line6 from "../assets/icons/location/stationLine/line6.svg";
import Line7 from "../assets/icons/location/stationLine/line7.svg";
import Line8 from "../assets/icons/location/stationLine/line8.svg";
import Line9 from "../assets/icons/location/stationLine/line9.svg";
import Line10 from "../assets/icons/location/stationLine/line10.svg";
import Line11 from "../assets/icons/location/stationLine/line11.svg";
import Line12 from "../assets/icons/location/stationLine/line12.svg";
import Line13 from "../assets/icons/location/stationLine/line13.svg";
import Line14 from "../assets/icons/location/stationLine/line14.svg";
import Line15 from "../assets/icons/location/stationLine/line15.svg";
import Line16 from "../assets/icons/location/stationLine/line16.svg";
import Line17 from "../assets/icons/location/stationLine/line17.svg";
import Line18 from "../assets/icons/location/stationLine/line18.svg";
import Line19 from "../assets/icons/location/stationLine/line19.svg";
import Line20 from "../assets/icons/location/stationLine/line20.svg";
import Line21 from "../assets/icons/location/stationLine/line21.svg";
import Line22 from "../assets/icons/location/stationLine/line22.svg";
import Line23 from "../assets/icons/location/stationLine/line23.svg";
import Line24 from "../assets/icons/location/stationLine/line24.svg";

// 매핑 (아이콘 SVG 안에 큰 PNG가 들어 있어 JS에 넣지 않고 이미지 주소로 씀 #520)
const lineIconMap: Partial<Record<number, string>> = {
  1: Line1,
  2: Line2,
  3: Line3,
  4: Line4,
  5: Line5,
  6: Line6,
  7: Line7,
  8: Line8,
  9: Line9,
  10: Line10,
  11: Line11,
  12: Line12,
  13: Line13,
  14: Line14,
  15: Line15,
  16: Line16,
  17: Line17,
  18: Line18,
  19: Line19,
  20: Line20,
  21: Line21,
  22: Line22,
  23: Line23,
  24: Line24,
};

// 호선 변환 함수
export const stationLineConversion = (line: number): string | null => {
  return lineIconMap[line] || null;
};
