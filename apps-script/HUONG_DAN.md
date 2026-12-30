# Cài Apps Script (làm một lần, khoảng 5 phút)

1. Tạo Google Sheet mới tên `NP Vocabulary Results` (tài khoản Google của cô).
2. Trong Sheet: Extensions > Apps Script. Xoá code mặc định, dán toàn bộ `Code.gs`.
3. Project Settings (bánh răng) > Script properties > Add: `TEACHER_KEY` = một mật khẩu cô tự chọn (dùng để mở trang `teacher.html`).
4. Deploy > New deployment > loại Web app. Execute as: Me. Who has access: Anyone. Bấm Deploy, cho phép quyền khi được hỏi.
5. Copy URL dạng `https://script.google.com/macros/s/.../exec` và ID của Sheet (đoạn giữa `/d/` và `/edit` trên thanh địa chỉ), gửi cho Claude để điền vào `config.js` và chấm bài viết.
Mỗi lần sửa Code.gs phải Deploy > Manage deployments > Edit > New version.
