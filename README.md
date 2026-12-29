# Mượn Lực

Game giải đố: mười bốn Hiếu đang trôi trong mười bốn vũ trụ. Ném tàu đi đón từng người, bằng lực hấp dẫn đi mượn của hành tinh, sao neutron và hố đen.

**[Chơi ngay](https://nguyenthienhieu71.github.io/muon-luc/)** · Điện thoại và máy tính · Tiếng Việt và English

![Màn hình chính, mười bốn phi hành gia từ mười bốn vũ trụ](docs/1.jpg)

## Cách chơi

Kéo ngược hướng muốn bay rồi thả. Khi tàu đang bay, nhấn giữ để thời gian chậm lại, rồi kéo và thả để đốt phần nhiên liệu còn thừa. Nhặt đủ ba tinh thể nếu bạn thích thử thách.

- **14 màn**, mỗi màn thêm một ý: lướt qua hành tinh đang chạy để lấy đà như Voyager, lỗ sâu, phản vật chất, hố đen làm đồng hồ trên tàu chạy chậm hơn ở nhà.
- **Vũ trụ hôm nay**: mỗi ngày một màn mới, ai chơi cũng gặp cùng một màn.

| Vũ trụ con Rồng | Vũ trụ thức tỉnh |
|---|---|
| ![](docs/2.jpg) | ![](docs/3.jpg) |

## Bên trong

Đường chấm dự đoán và chuyến bay thật chạy cùng một đoạn mã với bước thời gian cố định, nên kéo giống nhau thì bay giống nhau trên mọi máy.

Màn nào cũng giải được. Một chương trình đã bay thử rất nhiều cú ném để tìm lời giải, và test bay lại từng lời giải mỗi khi có thay đổi. Màn hằng ngày cũng được kiểm tra như vậy ngay trên máy bạn trước khi hiện ra.

| Tệp | Việc |
|---|---|
| `src/sim.ts` | Vật lý của chuyến bay |
| `src/search.ts` | Tìm lời giải cho một màn |
| `src/daily.ts`, `src/daily.worker.ts` | Dựng màn của ngày hôm nay |
| `src/paint.ts`, `src/sound.ts` | Vẽ và phát tiếng, không dùng tệp âm thanh nào |
| `tools/design.ts` | Công cụ thiết kế màn: `node tools/design.ts [tên màn]` |

## Chỗ nào chưa thật

Lực hấp dẫn theo nghịch đảo bình phương, nhưng kích thước và khối lượng đã chỉnh cho vừa màn hình. Lỗ sâu, và lực đẩy ở vũ trụ phản vật chất, là để chơi: ngoài đời phản vật chất vẫn rơi xuống như vật chất thường.

## Chạy trên máy

```bash
npm install
npm run dev      # mở http://localhost:5173
npm test
npm run build    # ra thư mục dist, chỉ gồm tệp tĩnh
```

Cần Node 22.18 trở lên. Mỗi lần đẩy lên `main`, GitHub Actions chạy test, build rồi đưa lên GitHub Pages.

Hình phi hành gia lấy từ [portfolio của tôi](https://nguyenthienhieu71.github.io). Phông chữ Anybody và Be Vietnam Pro theo giấy phép SIL Open Font License. Mã nguồn theo giấy phép [MIT](LICENSE).
