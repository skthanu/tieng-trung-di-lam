# Tiếng Trung Đi Làm

Webapp học tiếng Trung cho người Việt đi làm, từ con số 0, chủ yếu dùng trên điện thoại. Học tại https://skthanu.github.io/tieng-trung-di-lam/. Giáo trình từng bài xem ở `GIAO-TRINH.md` (chỉ có trên máy, không đưa lên GitHub).

## Mở lên học

- **Trên máy tính:** bấm đúp `index.html`.
- **Trên điện thoại:** mở https://skthanu.github.io/tieng-trung-di-lam/ bằng Safari hoặc Chrome, rồi chọn "Thêm vào màn hình chính". Muốn học không cần mạng thì vào Cài đặt, bấm "Tải hết giọng đọc về máy" (khoảng 22 MB).

Chỉ đưa thư mục `webapp` lên mạng, không đưa các thư mục nằm cạnh nó.

## Trong app có gì

- **Học:** 7 chặng, 59 bài. Chặng đầu có 11 bài rất ngắn, mỗi bài 2 đến 5 từ; từ chặng sau mỗi bài khoảng 10 phút, chia thành phần và nghỉ được giữa các phần. Bài học xong được chấm 1 đến 3 sao. Chặng nào biết rồi thì làm bài kiểm tra, đúng 80% là bỏ qua được. Thoát giữa bài thì lần sau học tiếp từ chỗ dừng.
- **Trong mỗi bài:** thẻ từ có hình, dòng "Đọc gần như" viết kiểu tiếng Việt, nghĩa dưới từng chữ trong câu, hội thoại có nhân vật. Đáp án chỉ lấy từ người học đã gặp. Quen rồi thì tắt dòng "Đọc gần như" và nghĩa từng chữ trong Cài đặt.
- **Luyện phát âm:** 6 bài riêng ở cuối màn Học, không bắt buộc.
- **Ôn tập:** từ đã học tự quay lại sau 1, 2, 4, 8, 16, 32, 64 ngày. Có danh sách từ hay quên và phần nghe nối tiếp các đoạn hội thoại.
- **Tình huống:** 10 cuộc trò chuyện (gặp sếp, chốt giờ họp, xin nghỉ, gọi món, đàm phán giá…). Chọn câu đáp, sai thì được giải thích.
- **Sổ tay:** tra từ bằng tiếng Việt, phiên âm hoặc chữ Hán; từ theo chủ đề; câu dùng ngay; ngữ pháp đã học; bảng phát âm; 34 bộ thủ; đổi tên mình sang tiếng Trung.
- **Thẻ chấm công:** mỗi ngày học được một dấu đỏ 到 (có mặt).

Màu phiên âm: thanh 1 xanh dương, thanh 2 cam, thanh 3 tím, thanh 4 đỏ, thanh nhẹ xám.

## Micro

- **Thử giọng** ở phần luyện phát âm vẽ đường cao thấp của giọng ngay trên máy, không gửi đi đâu. Đây là gợi ý, không phải chấm điểm: thử trên 304 tiếng người bản xứ thì máy nhận đúng 283.
- **Nói theo** trong bài dùng dịch vụ nhận giọng của trình duyệt, nên cần mạng và đoạn ghi âm được gửi tới Google hoặc Apple. Trình duyệt không có dịch vụ này thì app cho thu lại để tự so với mẫu.
- Bước nào dùng micro cũng bỏ qua được.

## Tiến độ học

Chỉ lưu trong trình duyệt đang dùng. Đổi máy hoặc xóa dữ liệu trình duyệt là mất, nên thỉnh thoảng vào Cài đặt bấm "Lưu ra file". Sang máy mới chọn "Khôi phục từ file".

## Các file

| Chỗ | Để làm gì |
|---|---|
| `noidung/` | Toàn bộ bài học, sổ tay, tình huống, dạng chữ thường. Muốn sửa bài thì sửa ở đây |
| `noidung/hinh.txt` | Từ nào dùng hình nào, hình và cảnh của từng bài |
| `noidung/nghia-ngan.txt` | Nghĩa ngắn hiện dưới từng chữ trong câu |
| `noidung/phat-am.txt` | 6 bài luyện phát âm |
| `js/bai.js` | Các dạng bài tập, cách chạy một bài, bài ôn, bài kiểm tra |
| `js/man.js` | Các màn hình ngoài bài học |
| `js/nen.js` | Lưu tiến độ, lịch ôn, phiên âm, phát tiếng, nét chữ |
| `js/noi.js` | Micro, đường thanh điệu, chấm nói |
| `js/ten.js` | Bảng đổi tên Việt sang chữ Hán |
| `js/data.js`, `js/goi.js`, `js/net/`, `audio/`, `img/`, `sw.js` | Công cụ tạo ra, đừng sửa tay |
| `tools/`, `tests/` | Công cụ dựng và kiểm thử |

## Sửa bài rồi đưa bản mới lên

1. Sửa file trong `noidung/`, rồi chạy `python tools/dung.py soat`. Lệnh này báo từ nào dùng trước khi dạy và phiên âm nào đáng ngờ. Mỗi dòng bắt đầu bằng một ký hiệu, các phần cách nhau bằng dấu `|`, chữ Hán tách từ bằng dấu cách:

   | Ký hiệu | Nội dung |
   |---|---|
   | `@` | Chặng: số, tên, tóm tắt, bối cảnh |
   | `=` | Bài: số, chữ trên ô, tên, mục tiêu |
   | `w` | Từ: chữ, phiên âm, Hán Việt, nghĩa, câu ví dụ, nghĩa câu |
   | `m`, `e` | Mẫu câu: tên, giải thích; các ví dụ bên dưới |
   | `d`, `tên:` | Hội thoại: bối cảnh; từng lời thoại |
   | `q` | Câu hỏi về hội thoại: câu hỏi, đáp án đúng, hai đáp án sai |
   | `k`, `t` | Một chữ: chữ, thành phần, cách nhớ; mẹo ở công sở |
   | `n` | Ghi chú ngắn. Thêm `thanh` ở cuối thì hiện bảng bốn màu, thêm `dau` thì hiện ở đầu bài |
   | `s`, `v`, `b` | Chỉ ở `phat-am.txt`: âm, cặp âm để phân biệt, bộ thanh để nghe |
   Thêm từ mới thì ghi hình của từ đó vào `noidung/hinh.txt` rồi chạy `python tools/hinh.py` để tải hình về.
2. Có câu mới thì đọc tiếng: `python tools/doc.py ../nguyen-lieu/tts ../nguyen-lieu/wav 0/1 ../nguyen-lieu/cmn`. Câu nào có rồi thì tự bỏ qua. Thư mục `nguyen-lieu` nằm cạnh `webapp`, chứa giọng máy, tiếng gốc, nét chữ và phông gốc.
3. Đóng gói: `python tools/dong.py net ../nguyen-lieu`, `python tools/dong.py phong ../nguyen-lieu`, `python tools/dong.py tieng ../nguyen-lieu`. Có chữ Hán mới thì tải nét chữ trước bằng `tools/tai.py`. Cuối cùng **luôn chạy** `python tools/dong.py ban` để máy người học biết có bản mới.
4. Kiểm thử (cần `pip install playwright soundfile`; thêm chữ `webkit` để thử bằng nhân Safari):
   - `python tests/choi.py 0` … `6`, `p`: tự học trọn từng chặng và phần phát âm, kèm soát đáp án có từ chưa học.
   - `python tests/man.py on`, `vai`, `so`, `cai`, `mang`, `tep`: ôn tập, tình huống, sổ tay, sao lưu, mất mạng, mở bằng file.
   - `python tests/noi.py`: micro và chấm nói. `python tests/thanh.py`: độ chính xác khi nhận thanh.
5. Đẩy lên GitHub, trang tự cập nhật sau khoảng một phút.

## Nguồn

Giọng người thật cho từ và âm tiết: Audio-CMN (CC BY-SA 4.0). Giọng đọc câu và những từ còn thiếu: Kokoro-82M v1.1-zh (Apache 2.0). Nét chữ: Hanzi Writer (MIT), Make Me a Hanzi (Arphic Public License). Hình minh họa: Fluent Emoji của Microsoft (MIT). Phông chữ: Archivo và LXGW WenKai (SIL OFL). Ghi đầy đủ trong app, mục Sổ tay, Nguồn và giấy phép.
