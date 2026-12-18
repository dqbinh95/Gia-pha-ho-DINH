# Gia Phả · Tài khoản và cây riêng

## Bản Cloudflare

Trang gốc giữ nguyên cây đã công khai. Đường dẫn `/tai-khoan` mở khu vực riêng. Dữ liệu tài khoản trực tuyến tách khỏi dữ liệu thử trên máy. Cơ sở dữ liệu dùng [SQLite trong Durable Objects](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/). Bản triển khai này giới hạn 6 MB mỗi phiên bản để chừa khoảng trống dưới [giới hạn kích thước hàng](https://developers.cloudflare.com/durable-objects/platform/limits/). Nếu ảnh quá lớn, giảm ảnh trước khi lưu.

Khởi tạo quản trị viên bằng liên kết riêng một lần đã tạo trên máy chủ dự án. Mã nguồn chỉ chứa giá trị SHA-256 của khóa ngẫu nhiên 256 bit. Sau khi có quản trị viên, API khởi tạo bị đóng. Mặc định mọi đăng ký mới phải chờ duyệt. Chưa bật xác minh hộp thư và gửi email. Khi cấp quyền, chuyển liên kết riêng trực tiếp cho người nhận qua kênh đã biết. Liên kết hết hạn sau 48 giờ.

Worker dùng scrypt với N = 32768, r = 8, p = 3 và salt riêng theo [hướng dẫn lưu mật khẩu OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html). Cookie phiên chỉ dùng HTTPS. Chỉ chấp nhận yêu cầu ghi cùng nguồn. Để bật Google, thiết lập hai secret `GOOGLE_CLIENT_ID` và `GOOGLE_CLIENT_SECRET` trong Worker, đăng ký URL callback `https://gia-pha-ho-dinh.dqbinh95.workers.dev/google/callback`. Không đưa secret vào kho mã.

Wrangler chạy `node accounts/build.cjs` để tạo tài nguyên công khai và gói giao diện tài khoản đã bỏ dữ liệu nhúng. Giữ nguyên tên Worker, lớp FamilyRegistry, binding FAMILY và định danh registry-v1 khi nâng cấp. Tránh xóa lớp hoặc đổi định danh vì có thể mất quyền truy cập dữ liệu. Nếu cần lùi giao diện, giữ nguyên binding và kho dữ liệu. Bản sao JSON của chủ cây chỉ chứa dữ liệu cây, không chứa tài khoản hay lịch sử quyền.

## Mở lần đầu trên Windows

Chạy `accounts/start-preview.ps1` từ thư mục dự án bằng PowerShell. Máy cần Node.js 24.24 có SQLite và Argon2. Bản thử chỉ lắng nghe ở `127.0.0.1:4187`. Dữ liệu nằm trong `%LOCALAPPDATA%\GiaPha\preview`, tách khỏi thư mục mã nguồn. Không đưa thư mục dữ liệu, tệp khởi tạo, cookie hoặc khóa OAuth lên Git.

1. Mở `%LOCALAPPDATA%\GiaPha\preview\bat-dau.html` trên máy này. Đặt tên, email và mật khẩu quản trị riêng tối thiểu 12 ký tự. Liên kết tạo quản trị viên chỉ dùng được một lần. Không chia sẻ tệp đó.
2. Những lần sau mở [Gia Phả trên máy này](http://127.0.0.1:4187/). Sau khi khởi động lại máy, chạy lại tệp PowerShell. Ứng dụng dùng lại cơ sở dữ liệu cũ.
3. Chọn **Cây của tôi → Tạo cây mới**, nhập tên và người đầu tiên. Có thể dùng **Nhập bản sao JSON** với tệp mẫu ở `output/tai-khoan/cay-mau.json`.
4. Chọn người, sửa, kéo ô rồi bấm **Lưu thay đổi**. Đợi thông báo đã lưu kèm số phiên bản. Bản nháp tự lưu trong tab hiện tại khi bộ nhớ trình duyệt còn đủ. Lưu lên máy chủ trước khi đóng tab, chuyển thiết bị hoặc đăng xuất.
5. Mở **Quản lý** trên thẻ cây để tải JSON riêng hoặc khôi phục một phiên bản trước. Cơ sở dữ liệu giữ tối đa 15 phiên bản trước đó trên mỗi cây. Khôi phục tạo phiên bản mới. Mỗi phiên bản tối đa 16 MB. Giới hạn mặc định 100 MB cho mỗi chủ cây tính trên dữ liệu cây và các phiên bản.
6. Nếu người khác lưu trước, tải bản nháp JSON từ **Thay đổi**, mở lại cây để kiểm tra và nhập bản nháp thành cây riêng khi cần đối chiếu. Ứng dụng chưa tự ghép hai bản sửa.
7. Bản in đã xuất giữ tối đa năm tệp trong bộ nhớ trang đang mở. Tải bản cần giữ xuống máy. Cấu hình in đã lưu nằm trong phiên của tab. Dữ liệu thành viên, tọa độ, bộ lọc có dịch chuyển và kiểu ô đã lưu đi cùng cây.

## Thử nhiều tài khoản

Dùng cửa sổ riêng tư hoặc hồ sơ trình duyệt khác trên cùng máy. Các tab thông thường dùng chung phiên đăng nhập.

- **Tự đăng ký** bằng email và mật khẩu. Quản trị viên vào **Quản trị hệ thống → Duyệt**. Có thể chuyển cài đặt sang tự động duyệt hoặc tạm đóng. Ở chế độ tự động, người đăng ký mới vào được hệ thống ngay. Email đăng ký bằng mật khẩu chưa được xác minh qua hộp thư.
- **Tạo sẵn** bằng **Quản trị hệ thống → Tạo tài khoản**. Nhập email và chuyển liên kết kích hoạt riêng cho đúng người. Người nhận đặt mật khẩu để hoàn tất. Mỗi liên kết có hạn 48 giờ. Chưa tự gửi thư.
- **Mời vào cây** bằng **Chia sẻ** trên thẻ cây. Chọn email và vai trò, chuyển liên kết riêng. Người nhận đăng nhập đúng email và chọn **Nhận lời mời**. Người dùng mới vẫn cần được duyệt theo cài đặt. Để chuyển tài khoản, đăng xuất trước khi mở liên kết.
- **Chủ cây** quản lý thành viên, xuất tệp, sao lưu, quản lý phiên bản và phân quyền. **Người biên tập** có thể đọc cả nội dung riêng, chỉnh sửa và lưu, bao gồm tải bản nháp để xử lý xung đột. **Người xem** chỉ nhận sơ đồ cùng tên, giới tính và năm, đã bỏ ghi chú, tiểu sử và ảnh. Nội dung từng được người nhận tải xuống hoặc chụp lại vẫn có thể tồn tại sau khi thu hồi quyền.
- **Quản trị hệ thống** thấy email, tên tài khoản, số cây, dung lượng và nhật ký thao tác. Vai trò này không tự cấp quyền đọc cây. Người có toàn quyền máy chủ vẫn truy cập được tệp SQLite. Bảo vệ quyền truy cập máy chủ và bản sao lưu.
- Khi khóa tài khoản, phiên máy chủ bị hủy. Khi thu hồi quyền, yêu cầu tiếp theo bị từ chối. Trình biên tập kiểm tra định kỳ 20 giây và khi cửa sổ được kích hoạt lại.

## Dữ liệu cũ và phát hành

Ứng dụng lấy phần giao diện và logic từ `index.html`, bỏ toàn bộ cây nhúng trước khi tạo trang cho từng người. Không tự đọc bản nháp của website cũ. Không chuyển dữ liệu thật trong quá trình thử.

Trên trang tài khoản Cloudflare, quản trị viên chọn **Cây của tôi → Lấy lại cây cũ** trong đúng trình duyệt đã sửa gia phả. Khi có dữ liệu trên máy, ứng dụng chỉ dùng bản đã lưu. Bản nháp chưa lưu vẫn ở trang cũ. Nếu không có dữ liệu trình duyệt, hộp thoại ghi rõ nguồn là bản công khai. Kiểm tra nguồn và số người trước khi xác nhận. Ứng dụng tạo một cây riêng, đọc lại toàn bộ trạng thái để so sánh và ngăn sao chép trùng. Từ đó, dùng **Mở bản riêng** để chỉnh sửa trên tài khoản. Hai bản lưu độc lập.

Để chuyển sau khi được duyệt, lấy bản sao đầy đủ từ đúng trình duyệt lưu cây. Kiểm tra bản đã lưu và bản nháp. Bản JSON có schema `gia-pha/1` hoặc `dinh-tree/1` được nhập thành một cây mới từ trạng thái thành viên, lựa chọn và kiểu trình bày. Cấu hình máy in, lịch sử và góc nhìn tạm thời của bản cũ không được nhập. Trường hợp dùng bản in tự cân bằng hoặc cây có thay đổi chưa lưu cần đối chiếu tọa độ riêng. Kiểm tra số người, họ tên, quan hệ, thứ tự, năm, ghi chú, ảnh, tọa độ và dải ngang trước khi chuyển sang cây mới. Duy trì bản gốc để có thể quay lại. Các bản đã công khai trước đây vẫn có thể truy cập qua trang cũ, kho mã hoặc bản tải xuống.

Hướng dẫn sau dành cho máy chủ Node.js độc lập. Chạy một tiến trình với SQLite trên đĩa bền vững. Không phục vụ thư mục dự án như thư mục tệp công khai. Chỉ máy chủ ứng dụng được phép trả các tài nguyên đã liệt kê.

- Dùng `node accounts/server.cjs` sau proxy HTTPS chuyển nguyên Host, đặt `APP_ORIGIN` bằng địa chỉ HTTPS chính xác không có dấu gạch chéo cuối, `APP_DATA` là thư mục dữ liệu riêng và `PORT` là cổng loopback. Dùng khóa trong `setup.key` của máy chủ cho đường dẫn `/#setup=<khóa>` ở lần đầu, giữ kín khóa. Đăng ký và đăng nhập cần thêm giới hạn lưu lượng ở proxy, xác minh email và quy trình phục hồi tài khoản trước khi mở rộng.
- Để bật Google, cấu hình biến môi trường `GOOGLE_CLIENT_ID` và `GOOGLE_CLIENT_SECRET` trên máy chủ, đăng ký địa chỉ chuyển hướng `APP_ORIGIN/google/callback` tương ứng. Luồng dùng mã ủy quyền, state, PKCE và hồ sơ đã xác minh. Không tự nối tài khoản mật khẩu có email trùng. Tham khảo [Google OpenID Connect](https://developers.google.com/identity/openid-connect/openid-connect). Chưa thử bằng thông tin Google thật.
- Mật khẩu sử dụng Argon2id với bộ nhớ 32 MiB, ba lượt và salt riêng. Cookie phiên HttpOnly, SameSite=Lax và Secure khi dùng HTTPS. Xem [hướng dẫn lưu mật khẩu của OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) và [hướng dẫn quản lý phiên](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html).
- Sao lưu cơ sở dữ liệu bằng cơ chế sao lưu SQLite hoặc dừng tiến trình trước khi sao chép cả thư mục dữ liệu, gồm cả WAL nếu có. Thử phục hồi ở môi trường riêng. Không đưa mật khẩu hoặc bản sao dữ liệu thật vào tệp kiểm thử.

## Kiểm thử

Từ thư mục gốc chạy `node tools/preview.cjs` để tạo mẫu giả rồi `node accounts/test.cjs` với Playwright và Edge. Mỗi lần chạy tạo cơ sở dữ liệu thử riêng trong `tmp` và dùng cổng 4194. Bộ kiểm thử bao gồm đăng ký, phê duyệt, đóng đăng ký, cấp liên kết, khóa, liên kết dùng một lần, quyền chéo, dữ liệu riêng, lưu đồng thời, phục hồi, kéo ô, dải ngang, PDF, giao diện di động và tải lại. Chạy thêm `node tools/member-edit.cjs` và `node tools/drag-font.cjs` để kiểm tra bản ngoại tuyến. Không thay thế việc thử điện thoại thật, duyệt bản in hoặc kiểm toán bảo mật.
