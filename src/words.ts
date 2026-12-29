export type Lang = 'vi' | 'en';
type Pair = [string, string];
const W = {
  title: ['Mượn Lực', 'Borrowed Pull'], lang: ['Switch to English', 'Chuyển sang tiếng Việt'],
  lede: ['Mười bốn Hiếu đang trôi trong mười bốn vũ trụ. Ném tàu đi đón từng người, bằng lực hấp dẫn đi mượn.', 'Fourteen Hiếus are adrift in fourteen universes. Throw a ship and fetch them all, on gravity you have borrowed.'],
  play: ['Bắt đầu', 'Start'], resume: ['Chơi tiếp', 'Continue'], daily: ['Vũ trụ hôm nay', 'Universe of the day'], making: ['Đang dựng vũ trụ hôm nay…', 'Building today’s universe…'], broken: ['Chưa dựng được vũ trụ hôm nay. Bạn tải lại trang rồi thử lần nữa nhé.', 'Today’s universe could not be built. Please reload the page and try again.'],
  worlds: ['Chọn vũ trụ', 'Choose a universe'], locked: ['chưa mở', 'locked'], got: ['{n} trên 3 tinh thể', '{n} of 3 crystals'],
  map: ['Bản đồ', 'Map'], sound: ['Âm thanh', 'Sound'], retry: ['Ném lại', 'Throw again'], hint: ['Gợi ý', 'Hint'], fast: ['Tua nhanh', 'Faster'],
  fuel: ['Nhiên liệu', 'Fuel'], throws: ['Lần ném {n}', 'Throw {n}'], ship: ['Trên tàu', 'On board'], home: ['Ở nhà', 'At home'], sec: ['{n} giây', '{n} s'],
  crash: ['Đâm rồi. Lực kéo mạnh gấp bốn khi bạn đến gần gấp đôi.', 'Crashed. Get twice as close and the pull is four times as strong.'],
  rock: ['Trúng thiên thạch. Nó không kéo ai cả, chỉ đứng chắn đường.', 'Hit an asteroid. It pulls on nobody, it is just in the way.'],
  swallowed: ['Hố đen không trả lại thứ gì. Đồng hồ trên tàu dừng ở {n} giây.', 'Black holes give nothing back. The clock on board stopped at {n} seconds.'],
  lost: ['Trôi mất rồi. Thử chậm lại một chút để lực hấp dẫn có thời gian làm việc.', 'Gone adrift. Try a little slower, and give gravity time to work.'],
  'hint.on': ['Vệt sáng là đoạn đầu của một đường bay lấy đủ ba tinh thể.', 'The bright trace is the start of a flight that takes all three crystals.'],
  next: ['Vũ trụ tiếp theo', 'Next universe'], again: ['Chơi lại màn này', 'Play it again'], share: ['Chép kết quả', 'Copy result'], copied: ['Đã chép', 'Copied'],
  'r.crystals': ['Tinh thể', 'Crystals'], 'r.throws': ['Số lần ném', 'Throws'], 'r.fuel': ['Nhiên liệu đã dùng', 'Fuel used'], 'r.gain': ['Tốc độ mượn được', 'Speed borrowed'], 'r.young': ['Tàu trẻ hơn ở nhà', 'Ship younger than home by'],
  all: ['Hội đồng Hiếu đã đủ người', 'The Council of Hiếu is complete'], allText: ['Mười bốn vũ trụ, một chiếc tàu, và rất nhiều lực đi mượn.', 'Fourteen universes, one ship, and a great deal of borrowed pull.'],
  field: ['Bàn chơi. Kéo ngược để ngắm, thả để ném. Bàn phím: mũi tên để ngắm, phím cách để ném, R để ném lại.', 'Playing field. Pull back to aim, let go to throw. Keyboard: arrows to aim, space to throw, R to throw again.'],
  'dailyText': ['Mai lại có một Hiếu khác bị lạc.', 'Tomorrow another Hiếu will be lost.'],

  'n.fall': ['Hiếu, vũ trụ này', 'Hiếu, this universe'], 'q.fall': ['Ơ, về nhà rồi. Mà vẫn đang rơi.', 'Oh, home again. Still falling, though.'],
  'h.fall': ['Kéo ngược như kéo ná rồi thả tay. Đừng né hành tinh, để nó bẻ cong đường bay giúp bạn.', 'Pull back like a slingshot and let go. Do not avoid the planet: let it bend your path for you.'],
  'n.cat': ['Hiếu, vũ trụ loài mèo', 'Hiếu, the cat universe'], 'q.cat': ['Hộp nào cũng chui vào. Hố đen cũng là một cái hộp.', 'If it fits, I sits. A black hole is just a box.'],
  'h.cat': ['Hai hành tinh thì có hai khúc cua. Lao vào khúc đầu quá nhanh là lỡ khúc sau.', 'Two planets make two bends. Take the first too fast and you miss the second.'],
  'n.diver': ['Hiếu, vũ trụ dưới biển', 'Hiếu, the undersea universe'], 'q.diver': ['Hai vạn dặm dưới chân trời sự kiện.', 'Twenty thousand leagues under the event horizon.'],
  'h.diver': ['Đường thẳng bị chặn rồi. Vòng xuống bên dưới đại dương đó mà đi.', 'The straight way is blocked. Go round underneath that ocean.'],
  'n.pixel': ['Hiếu, vũ trụ 8-bit', 'Hiếu, the 8-bit universe'], 'q.pixel': ['Hết mạng rồi. Bỏ thêm xu để rơi tiếp.', 'Out of lives. Insert coin to keep falling.'],
  'h.pixel': ['Mặt trăng chỉ chạy khi tàu đã bay. Hãy ngắm vào chỗ nó sẽ tới.', 'The moon only moves once you have thrown. Aim for where it is going to be.'],
  'n.robot': ['Hiếu, vũ trụ máy móc', 'Hiếu, the machine universe'], 'q.robot': ['Lỗi 0x71: không tìm thấy mặt đất.', 'Error 0x71: ground not found.'],
  'h.robot': ['Bình lần này nhỏ. Lướt qua sau lưng một hành tinh đang chạy để mượn tốc độ của nó, như Voyager từng làm.', 'A small tank this time. Slip behind a moving planet and borrow its speed, as Voyager did.'],
  'n.bones': ['Hiếu, vũ trụ cũ kỹ', 'Hiếu, a very old universe'], 'q.bones': ['Chờ build xong từ thời Big Bang trước.', 'Been waiting on this build since the last Big Bang.'],
  'h.bones': ['Khi tàu đang bay, nhấn giữ để thời gian chậm lại. Kéo rồi thả để đốt phần nhiên liệu còn thừa.', 'While the ship flies, press and hold to slow time. Drag and let go to burn the fuel you have left.'],
  'n.maple': ['Hiếu, vũ trụ cây cối', 'Hiếu, the woodland universe'], 'q.maple': ['Rơi chậm lắm. Mình có cả mùa thu.', 'Falling slowly. I have all autumn.'],
  'h.maple': ['Ba lực kéo cùng lúc thì không có công thức chung nào giải được. Cứ ném thử thôi.', 'With three pulls at once there is no general formula. You just have to throw.'],
  'n.octo': ['Hiếu, vũ trụ tám tay', 'Hiếu, the eight-armed universe'], 'q.octo': ['Tám tay, vẫn không kịp nắm lấy cái gì.', 'Eight arms, and still nothing to hold on to.'],
  'h.octo': ['Bốn mặt trăng xoay như một cánh cửa. Canh lúc cửa mở.', 'Four moons turn like a revolving door. Catch it open.'],
  'n.paper': ['Hiếu, vũ trụ giấy', 'Hiếu, the paper universe'], 'q.paper': ['Không gian cong à? Ở đây chỉ gấp thôi.', 'Curved space? In here we only fold it.'],
  'h.paper': ['Không gian gấp lại ở hai cái vòng. Vào vòng này là ra vòng kia, hướng và tốc độ giữ nguyên.', 'Space is folded at the two rings. Go in one, come out of the other, same heading and same speed.'],
  'n.anti': ['Hiếu, vũ trụ phản vật chất', 'Hiếu, the antimatter universe'], 'q.anti': ['Đừng bắt tay mình. Thật đấy.', 'Do not shake my hand. Seriously.'],
  'h.anti': ['Năm 2023, CERN đo được phản vật chất cũng rơi xuống như mọi thứ. Riêng ở vũ trụ này thì nó đẩy bạn ra.', 'In 2023 CERN measured that antimatter falls down like everything else. In this universe only, it pushes you away.'],
  'n.dragon': ['Hiếu, vũ trụ con Rồng', 'Hiếu, the dragon universe'], 'q.dragon': ['Con Rồng cháu Tiên, theo nghĩa đen.', 'Descended from dragons. Literally.'],
  'h.dragon': ['Càng gần hố đen, đồng hồ trên tàu càng chậm. Bay sát thì trẻ lâu, sát quá thì khỏi về.', 'The closer to the black hole, the slower the clock on board. Fly close and stay young. Too close and you stay.'],
  'n.stars': ['Hiếu, vũ trụ chòm sao', 'Hiếu, the constellation universe'], 'q.stars': ['Bạn đang nhìn mình của nhiều năm trước.', 'You are seeing me as I was, years ago.'],
  'h.stars': ['Hai hố đen quay quanh nhau. Một ngày nào đó chúng sẽ nhập làm một, nhưng không phải trong lần ném này.', 'Two black holes circle each other. One day they will merge, but not during this throw.'],
  'n.hyper': ['Hiếu, vũ trụ bốn chiều', 'Hiếu, the four-dimensional universe'], 'q.hyper': ['Mình vừa xoay nửa vòng qua chiều thứ tư. Tay phải thành tay trái rồi.', 'I just turned half way round through the fourth dimension. My right hand is now my left.'],
  'h.hyper': ['Kéo, gấp, rồi đẩy. Mọi thứ bạn đã học, theo thứ tự đó.', 'Pull, fold, then push. Everything you have learned, in that order.'],
  'n.free': ['Hiếu, vũ trụ thức tỉnh', 'Hiếu, the awakened universe'], 'q.free': ['Hít một hơi chân không. Mình đâu có rơi, mình đang bay.', 'A deep breath of vacuum. I am not falling. I am flying.'],
  'h.free': ['Người cuối cùng. Hiếu này tự bay về được, nhưng được đón vẫn thích hơn.', 'The last one. This Hiếu could fly home alone, but being fetched is nicer.'],
  'n.daily': ['Vũ trụ ngày {d}', 'Universe of {d}'], 'h.daily': ['Hôm nay ai mở trang này cũng gặp đúng vũ trụ này.', 'Everyone who opens this page today gets this same universe.'],
} satisfies Record<string, Pair>;
export type Key = keyof typeof W;
let lang: Lang = 'en';
try { const l = localStorage.getItem('lang'); if (l === 'vi') lang = l; } catch { /* storage can be blocked */ }
export const current = () => lang;
/** the big title, in its two colours */
export const heading = () => (lang === 'vi' ? ['Mượn ', 'Lực'] : ['Borrowed ', 'Pull']);
export function setLang(l: Lang) { lang = l; try { localStorage.setItem('lang', l); } catch { /* fine */ } }
export const t = (k: Key, vars: Record<string, string | number> = {}) => W[k][lang === 'vi' ? 0 : 1].replace(/\{(\w+)\}/g, (_, n: string) => String(vars[n] ?? ''));
export const num = (v: number, digits = 0) => v.toLocaleString(lang === 'vi' ? 'vi-VN' : 'en-GB', { minimumFractionDigits: digits, maximumFractionDigits: digits });
