---
title: "Proposal"
date: 2026-11-25
weight: 2
chapter: false
pre: " <b> 2. </b> "
---

# Thành viên
- Nguyễn Hữu Quốc Huy 
- Nguyễn Hồng Nam
- Đặng Dương Mạnh Dũng

# P.M.B - Trò chơi cooperative multiplayer trên trình duyệt
## Một tựa game giải đố co-op trên nền tảng web, nơi người chơi chuyền bóng cho nhau và đưa bóng vào rổ.

### 1. Executive Summary (Tóm tắt điều hành)
P.M.B (Pass me Bro) được thiết kế dưới dạng web game nhằm giúp việc marketing, phát triển, tiếp cận và thu thập phản hồi của người chơi trước khi phát hành chính thức trở nên dễ dàng hơn. Trò chơi hỗ trợ cả chế độ single-player và online cooperative multiplayer. Một phòng multiplayer có ba vị trí người chơi và yêu cầu cả ba người chơi phải sẵn sàng trước khi host có thể bắt đầu trận đấu. Đề xuất này bao gồm trò chơi trên trình duyệt cùng các dịch vụ hỗ trợ về tài khoản, xã hội và trận đấu.

### 2. Problem Statement (Đặt vấn đề)
### Vấn đề là gì?
Việc phát triển một tựa game bằng các commercial game engine trong khoảng thời gian 3 tháng là điều chúng em cần cân nhắc thêm vì đường cong học tập (learning curve) khá dốc, do đó chúng em nhận thấy làm game trên nền tảng trình duyệt sẽ dễ dàng hơn để thử nghiệm ý tưởng và có thể sử dụng các dịch vụ AWS để vận hành một số chức năng của game. Trò chơi cần một backend cho tài khoản, quản lý phòng và giao tiếp multiplayer, cũng như lưu trữ bền vững (persistent storage) cho hồ sơ, bạn bè và bảng xếp hạng. Nhóm cũng nhận thấy rằng cách đơn giản nhất để chia sẻ quyền truy cập trò chơi là thông qua các đường link chia sẻ.

### Giải pháp
Trò chơi sử dụng các công nghệ web phổ biến: HTML5 cho cấu trúc và CSS cho phần hiển thị (styling). Phaser 4 đóng vai trò là game engine ở phía client, chịu trách nhiệm render đồ họa và các yếu tố trong game, kết hợp với Matter.js (được tích hợp sẵn trong Phaser) làm physics engine. Node.js cùng Express và Socket.IO vận hành backend, xử lý các HTTP API, authentication, vòng đời của phòng (room lifecycle) và các kết nối real-time.

Trên AWS, Amazon S3 và Amazon CloudFront lưu trữ và phân phối các tệp frontend tĩnh (HTML, JS, JSON, Phaser, âm thanh). Backend Node.js chạy trên Amazon EC2, với CloudFront chuyển tiếp lưu lượng API và Socket.IO đến đó. Dữ liệu ứng dụng được lưu trữ trong MongoDB Atlas. Backend là một tiến trình Node.js duy trì liên tục (persistent Node.js process), vì vậy dự án được mô tả là browser-based và cloud-hosted. Các dịch vụ AWS là hạ tầng dự kiến; mã nguồn backend và cấu hình triển khai vẫn cần được xác minh trước khi khẳng định là đã triển khai.

**Các chế độ chơi và nội dung**
- Offline single-player và authenticated ranked single-player.
- Online cooperative multiplayer với ba người chơi mỗi phòng.
- Mười định nghĩa màn chơi (`level01`-`level10`) với các bản đồ và tài nguyên (assets) theo chủ đề. Tiến trình chơi thực tế cần được xác nhận ở runtime, vì logic điều hướng hiện tại có một giới hạn màn tiếp theo (next-level limit) riêng biệt.
- Tính điểm: điểm hoàn thành, điểm chuyền bóng thành công, điểm sao, điểm thưởng lượt còn lại và hệ số độ khó (easy, medium, hard, insane).
- Các hệ thống gameplay Phaser/Matter cho việc ngắm bắn, ném, bắt bóng, vật lý bóng, phát hiện bóng vào rổ, nhân vật, sao, âm thanh và xây dựng màn chơi.

**Luồng phòng và trận đấu multiplayer**
1. Một người chơi đã xác thực (authenticated player) tạo hoặc tham gia phòng bằng mã phòng (room code).
2. Phòng hiển thị ba vị trí người chơi và trạng thái ready/not-ready.
3. Host có thể mời bạn bè, chuyển quyền host, đuổi (kick) người chơi và bắt đầu trận đấu khi tất cả các vị trí đã sẵn sàng.
4. Người chơi có thể chọn hoặc đổi nhân vật chơi của mình (vị trí "Bro").
5. Trận đấu đồng bộ hóa hướng di chuyển của người chơi, góc ngắm, cú ném, trạng thái bóng, hoàn thành lượt chuyền, thu thập sao, bóng chạm vành rổ, ném trượt và tiến trình màn chơi.
6. Người chơi có thể rời đi, đầu hàng (forfeit), kết nối lại (reconnect) hoặc tham gia lại (rejoin) một lobby hoặc trận đấu đang diễn ra.

**Tính năng bạn bè và xã hội**
- Tìm kiếm theo username.
- Lời mời kết bạn: gửi, chấp nhận, từ chối và cập nhật trạng thái yêu cầu.
- Trạng thái Online/offline được hiển thị trong giao diện xã hội.
- Lời mời vào phòng được gửi cho bạn bè, kèm xử lý chấp nhận/từ chối.
- Thông báo cho lời mời kết bạn, lời mời vào phòng, thay đổi host, bị kick và từ chối lời mời.

**Tài khoản, hồ sơ và tiến trình**
- Đăng ký và đăng nhập với tên hiển thị, username, ngày sinh, mật khẩu và ảnh đại diện (avatar) tùy chọn.
- Xác thực avatar: định dạng PNG, JPEG hoặc WebP, tối đa 5 MB, hỗ trợ thay thế và xóa.
- Thống kê hồ sơ: số màn đã hoàn thành, số trận thắng, điểm cao nhất và tổng điểm.
- Thẻ xếp hạng (rank cards) cho single-player và multiplayer, điểm rank, thứ hạng toàn cầu và hiển thị bậc rank (rank tier).
- Bảng xếp hạng (leaderboard) và các route được bảo vệ cho profile, multiplayer và ranked.

**Trạng thái hiện tại**
- **Đã triển khai trên client được đánh giá:** giao diện game, các hệ thống single-player Phaser, mười module màn chơi, các module giao diện/game multiplayer, các trình xử lý sự kiện (event consumers) phòng/xã hội, giao diện tài khoản/hồ sơ, giao diện bảng xếp hạng/rank, cùng các tài nguyên tĩnh và âm thanh.
- **Cần xác minh ở backend:** triển khai API, các handler của Socket.IO server, MongoDB schemas, thực thi authentication, lưu trữ bền vững kết quả và rank, chính sách kết nối lại (reconnect policy) và cấu hình triển khai.
- **Các quyết định còn bỏ ngỏ:** mô hình hạ tầng AWS cuối cùng (EC2 so với ECS/Fargate), ranh giới mô phỏng có thẩm quyền (authoritative simulation boundary), chiến lược mở rộng (scaling strategy), thu thập phản hồi/phân tích (feedback/analytics), tên miền production, khả năng quan sát (observability), sao lưu/khôi phục (backup/restore) và các giả định về ngân sách.

### Lợi ích và Tỷ suất hoàn vốn (ROI)
Phiên bản web mang đến cho người chơi cách tiếp cận trực tiếp để trải nghiệm P.M.B mà không cần cài đặt ứng dụng gốc (native application), đồng thời cung cấp cho nhóm một kênh để thử nghiệm trước khi phát hành và thu thập phản hồi. Một đường link chia sẻ có thể giúp việc truy cập trở nên dễ dàng hơn trong các buổi demo và hoạt động marketing.

Lợi nhuận tài chính và khoản tiết kiệm hàng tháng chưa được định lượng. Những chỉ số này nên được đánh giá sau khi ước tính chi phí hạ tầng và xác định lưu lượng người chơi dự kiến cũng như giá trị của phản hồi đối với kế hoạch phát hành.

### 3. Solution Architecture (Kiến trúc giải pháp)
Kiến trúc có hai luồng lưu lượng (traffic paths) chính. Đối với việc phân phối game, trình duyệt của người chơi gửi một yêu cầu HTTPS đến CloudFront, dịch vụ này phân phối các tài nguyên frontend từ một S3 origin riêng tư bằng Origin Access Control (OAC). Đối với các dịch vụ game, các yêu cầu API và Socket.IO đi qua CloudFront đến backend Node.js trên EC2. Backend đọc và ghi dữ liệu ứng dụng trong MongoDB Atlas, bao gồm người dùng, phòng và bảng xếp hạng.

Backend EC2 được đặt trong một VPC và được gắn với một security group. Sơ đồ cũng thể hiện IAM, AWS Systems Manager và Amazon CloudWatch để quản lý quyền, quản lý instance và giám sát. Sơ đồ mô tả một instance backend EC2 duy nhất, vì vậy thiết kế ban đầu nên được coi là mô hình triển khai đơn lẻ (single-instance deployment) cho đến khi bổ sung tính dự phòng (redundancy) và mở rộng (scaling). Điều này giúp giữ nguyên hợp đồng giao tiếp (contract) của Socket.IO hiện tại; việc thiết kế lại bằng API Gateway WebSocket và Lambda sẽ đòi hỏi một cuộc tái thiết kế chủ đích về giao thức (protocol) và quản lý trạng thái (state-management), nên không nằm trong baseline này.

**Architecture:**
<img width="3415" height="2099" alt="AWS Architecture-P M B - AWS Architecture drawio (2)" src="https://github.com/user-attachments/assets/6f779358-b2c8-4d73-8ff6-6ac86ecd7d69" />

**End-to-end workflow:**
<img width="1242" height="418" alt="AWS Architecture-P M B - End-to-End Workflow drawio" src="https://github.com/user-attachments/assets/9c69c324-2a3f-46d2-9930-8a945d6ef8bc" />

### Các dịch vụ AWS và công cụ bên ngoài được sử dụng
- **Amazon CloudFront:** Phân phối các tài nguyên frontend và đóng vai trò là điểm truy cập (entry point) cho lưu lượng API và Socket.IO.
- **Amazon S3:** Lưu trữ các tệp frontend tĩnh, bao gồm HTML, CSS, JavaScript và tài nguyên game.
- **Amazon EC2:** Chạy backend Node.js, Express và Socket.IO.
- **Amazon VPC:** Cung cấp ranh giới mạng và các subnet cho môi trường backend.
- **Internet Gateway và route table:** Cung cấp định tuyến internet cho VPC như được cấu hình trong sơ đồ.
- **Security Group:** Kiểm soát quyền truy cập mạng vào backend EC2.
- **AWS IAM:** Cung cấp quyền truy cập cho các tài nguyên và hoạt động trên AWS.
- **AWS Systems Manager:** Hỗ trợ quản lý instance từ xa.
- **Amazon CloudWatch:** Hỗ trợ giám sát, lưu trữ logs và khả năng quan sát vận hành (operational visibility).
- **AWS Secrets Manager hoặc Parameter Store:** Lưu trữ các thông tin bảo mật của backend như JWT secret và thông tin đăng nhập database.
- **MongoDB Atlas:** Dịch vụ database bên ngoài được sử dụng cho dữ liệu người dùng, phòng, bảng xếp hạng, hồ sơ và mối quan hệ xã hội; đây không phải là dịch vụ của AWS.

### Thiết kế thành phần (Component Design)
- **Game Client:** Web game Phaser 4, được phân phối đến người chơi thông qua CloudFront từ một S3 bucket.
- **Request Routing:** CloudFront chuyển tiếp các yêu cầu api và socket.io đến backend origin.
- **Backend:** Node.js và Express xử lý các yêu cầu HTTP; Socket.IO quản lý giao tiếp real-time và các sự kiện trong phòng.
- **Data Store:** MongoDB Atlas lưu trữ dữ liệu ứng dụng được xác định trong sơ đồ workflow.
- **Network and Operations:** EC2 instance chạy trong một VPC với security group; IAM, Systems Manager và CloudWatch hỗ trợ quản lý quyền truy cập và vận hành.

### 4. Technical Implementation (Triển khai kỹ thuật)
**Các giai đoạn triển khai**
- **Đánh giá Game và Kiến trúc:** Xác nhận quy tắc ba người chơi, mô hình trạng thái phòng (room state model), tên sự kiện (event names), khả năng truy cập màn chơi, quy tắc xếp hạng, trách nhiệm của authoritative server và thiết kế triển khai AWS. Xác định vị trí và đánh giá mã nguồn backend, các API route, Socket.IO handler, MongoDB schema và authentication middleware. (Giữa tháng 2)
- **Phân phối Frontend và tạo tài nguyên:** Xây dựng browser client, sản xuất và xuất bản các tài nguyên tĩnh lên S3 phía sau CloudFront. Xác minh việc đăng nhập, vòng đời phòng, luồng bạn bè, lời mời, chọn nhân vật và hành vi bảng xếp hạng trên client. (Giữa tháng 2)
- **Tích hợp Backend và Database:** Triển khai dịch vụ Node.js trên EC2, cấu hình định tuyến API và Socket.IO qua HTTPS/WSS, secrets, CORS, health checks, logs và backups, đồng thời kết nối MongoDB Atlas. (Cuối tháng 2)
- **Tích hợp và Phát hành:** Chạy các bài kiểm thử chức năng cho ba người chơi, kiểm thử kết nối lại (reconnect) và độ trễ (latency), kiểm thử phân quyền (authorization), kiểm thử tải (load tests) và kiểm thử khả năng tương thích trình duyệt/thiết bị trên toàn bộ workflow từ trình duyệt đến backend trước khi phát hành. (Đầu đến giữa tháng 3)

**Tiêu chí nghiệm thu (Acceptance Criteria)**
- Ba người dùng đã xác thực có thể tạo hoặc tham gia phòng, bật trạng thái sẵn sàng và bắt đầu một trận đấu được đồng bộ hóa.
- Các luồng tìm kiếm bạn bè, gửi lời mời kết bạn và mời vào phòng hoạt động tốt và đảm bảo phân quyền (authorization).
- Một người dùng bị ngắt kết nối có thể tham gia lại (rejoin) theo chính sách timeout/trạng thái đã được ghi chép.
- Việc chuyển quyền host và kick người chơi không thể được thực hiện bởi người không phải host.
- Điểm số, sao, lượt chuyền, kết quả và cập nhật rank/thống kê nhất quán giữa các client và cơ sở dữ liệu lưu trữ.
- Client đã triển khai sử dụng HTTPS/WSS và không có endpoint localhost nào bị hard-code.

**Yêu cầu kỹ thuật (Technical Requirements)**
- **Frontend:** HTML, CSS, JavaScript (ES modules), Vite, Phaser 4, Matter.js và Socket.IO client.
- **Backend:** Node.js, Express, Socket.IO, JWT authentication (`jsonwebtoken`, `bcryptjs`) và MongoDB driver, được host trên Amazon EC2.
- **Content Delivery:** Amazon S3 và CloudFront, bao gồm cấu hình OAC được hiển thị cho frontend origin.
- **Data:** Kết nối MongoDB Atlas cho dữ liệu người dùng, phòng, bảng xếp hạng, hồ sơ và dữ liệu xã hội trong phạm vi dự án.
- **Operations:** Quyền IAM, quy tắc Security Group, quyền truy cập Systems Manager, giám sát CloudWatch và quản lý secrets.
- **Các quyết định triển khai cần xác nhận:** kích thước EC2 instance, cấu hình backend origin, database tier, phương pháp sao lưu (backup), số lượng người chơi đồng thời dự kiến và giới hạn kết nối WebSocket.

### 5. Timeline & Milestones (Lộ trình & Cột mốc)
**Project Timeline**
- Thực tập (Tháng 10-12): 3 tháng.
  - Tháng 10: Tìm hiểu các dịch vụ và kiến thức AWS, lên kế hoạch cho Game Design Document.
  - Tháng 11: Bắt đầu hiện thực hóa dự án, lập trình, làm art và kết nối với các dịch vụ AWS.
  - Tháng 12: Build, kiểm thử (testing) và hoàn thiện sản phẩm cuối cùng.

### 6. Budget Estimation (Ước tính ngân sách)
<img width="1917" height="931" alt="image" src="https://github.com/user-attachments/assets/3581b074-e0d2-4863-90da-fa33319135d4" />

| Dịch vụ | Mức sử dụng | Chi phí ước tính (USD/tháng) |
|---|---|---|
| Amazon EC2 | t3.micro instance, 730 giờ | $9.64 |
| Amazon EC2 | 16 GB gp3 EBS volume | $1.54 |
| Amazon VPC | Public IPv4 address, 730 giờ | $3.65 |
| AWS Secrets Manager | 1 secret, 1,000 API requests | $0.41 |
| Amazon CloudFront | 5,000 HTTPS requests, 1 GB data transfer out | $0.13 |
| Amazon CloudWatch | Log storage (tối thiểu) | $0.00 |
| Amazon S3 | 0.053 GB storage | $0.00 |
| **Tổng cộng** | | **$15.35** |

### 7. Risk Assessment (Đánh giá rủi ro)
#### Ma trận rủi ro (Risk Matrix)
- **Gián đoạn mạng:** Người chơi có thể bị mất kết nối trong một phiên chơi co-op. Cần bổ sung xử lý reconnect và xác định điều gì xảy ra với phòng khi một người chơi bị rớt mạng.
- **Lỗi hoặc quá tải single-instance:** Sơ đồ chỉ hiển thị một backend EC2. Cần giám sát mức sử dụng tài nguyên và kiểm thử tải đồng thời dự kiến; bổ sung tính dự phòng (redundancy) hoặc scaling nếu yêu cầu tính khả dụng (availability) đòi hỏi.
- **Không nhất quán trạng thái multiplayer:** Độ trễ hoặc mất gói tin/sự kiện có thể khiến người chơi nhìn thấy các trạng thái game khác nhau. Cần xác định trạng thái game nào mang tính quyết định (authoritative) và kiểm thử khả năng đồng bộ hóa dưới điều kiện có độ trễ.
- **Truy cập trái phép hoặc lạm dụng:** Hạn chế quyền truy cập backend thông qua Security Group và xác thực (validate) các yêu cầu, tư cách thành viên phòng và mức sử dụng tài nguyên.
- **Chi phí phát sinh ngoài dự kiến:** Theo dõi thời gian chạy EC2, lưu lượng CloudFront, dung lượng/yêu cầu S3, chi phí giám sát và MongoDB Atlas. Cấu hình cảnh báo ngân sách và mức sử dụng.
- **Lệch giao thức (Protocol drift):** Payload của các sự kiện frontend và backend có thể bị sai lệch nhau. Sử dụng versioned event contract và shared schemas.
- **Gian lận do client tự quyết (Client-authority cheating):** Các client có thể gửi các cú ném, điểm số hoặc lượt thu thập sao không hợp lệ. Cần biến server thành authoritative cho các hành động quan trọng trong trận đấu và xác thực tư cách thành viên phòng cũng như lượt chơi hiện tại.
- **Lạm dụng authentication và session:** Bảo vệ JWT, password hash, tải lên avatar và các endpoint hồ sơ; áp dụng rate-limit cho đăng nhập, tìm kiếm và lời mời kết bạn.
- **Các trường hợp biên trong vòng đời phòng (Room lifecycle edge cases):** Xác định hành vi khi host mất kết nối, phòng đầy, lời mời trùng lặp, hoàn thành trận đấu, rejoin token hết hạn và đầu hàng (forfeit).
- **Mở rộng WebSocket (WebSocket scaling):** Socket.IO cần chiến lược stickiness/scaling nếu triển khai nhiều backend instance.
- **Dữ liệu và quyền riêng tư:** Xác định chính sách lưu trữ (retention) và kiểm soát truy cập đối với tài khoản, ngày sinh, avatar, rank và mối quan hệ xã hội.
- **Các tuyên bố kiến trúc chưa được chứng minh:** Yêu cầu đánh giá kiến trúc (architecture review) trước khi trình bày các dịch vụ AWS như thể đã được triển khai.
- **Tính khả dụng của database hoặc mất dữ liệu:** Thiết lập quy trình sao lưu và khôi phục (backup and recovery) phù hợp với gói MongoDB Atlas đã chọn.

#### Chiến lược giảm thiểu (Mitigation Strategies - Đang chờ xử lý)
- **Gián đoạn mạng:** Tự động kết nối lại Socket.IO ở phía client, kèm theo khoảng thời gian rejoin được ghi chép rõ ràng. Người chơi quay lại trong khoảng thời gian này sẽ tiếp tục đúng phòng và trận đấu đó, và trạng thái phòng được giữ trên server trong suốt khoảng thời gian này.
- **Lỗi hoặc quá tải single-instance:** Giám sát CPU, memory và các kết nối đang mở của EC2 trong CloudWatch, với các cảnh báo (alarms) được thiết lập trước khi instance chạm giới hạn. Kiểm thử tải (load-test) số phòng đồng thời dự kiến trước khi ra mắt để xác định kích thước instance và giới hạn kết nối.
- **Không nhất quán trạng thái multiplayer:** Server giữ quyền quyết định (authority) đối với các hành động quan trọng trong trận đấu (ném, chuyền, thu thập sao, tính điểm). Client chỉ render trạng thái đã được server xác nhận và không tự tính toán kết quả.
- **Truy cập trái phép hoặc lạm dụng:** Hạn chế quyền truy cập backend thông qua các quy tắc Security Group chỉ cho phép lưu lượng từ CloudFront và quyền truy cập quản trị. Xác thực JWT, tư cách thành viên phòng và quyền host trên mọi protected route và socket event. Áp dụng rate-limit cho đăng nhập, tìm kiếm người dùng và lời mời kết bạn.
- **Chi phí phát sinh ngoài dự kiến:** Thiết lập cảnh báo AWS Budgets cho chi tiêu EC2, CloudFront, S3 và CloudWatch, đồng thời đối chiếu hóa đơn hàng tháng với ước tính. Sử dụng giới hạn thời gian lưu giữ log (log retention limits) trong CloudWatch để kiểm soát dung lượng lưu trữ tăng lên.
- **Tính khả dụng của database hoặc mất dữ liệu:** Sử dụng tính năng automated backups và point-in-time restore của MongoDB Atlas ở các gói hỗ trợ. Giữ thông tin đăng nhập database trong Secrets Manager hoặc Parameter Store, không lưu trong mã nguồn.

#### Kế hoạch dự phòng (Contingency Plans - Đang chờ xử lý)
- **Lỗi EC2 instance:** Khởi chạy lại backend từ template Infrastructure-as-Code (IaC) hoặc AMI, và khôi phục cấu hình môi trường từ Secrets Manager hoặc Parameter Store. Các trận đấu đang diễn ra sẽ bị mất trong trường hợp này và người chơi được đưa trở lại lobby.
- **Phát hành backend bị lỗi:** Roll back về phiên bản backend trước đó và giữ bản build cũ cho đến khi bản mới được xác minh. Các bản phát hành frontend được roll back bằng cách trỏ lại CloudFront về bản build S3 trước đó.
- **Sự cố hoặc mất dữ liệu database:** Khôi phục từ bản sao lưu Atlas gần nhất và kiểm thử quy trình khôi phục trước khi ra mắt. Ghi lại thời gian khôi phục để nhóm nắm được khung thời gian phục hồi thực tế.
- **Suy giảm dịch vụ multiplayer:** Nếu backend Socket.IO bị sập hoặc quá tải, vẫn giữ chế độ offline single-player hoạt động để người chơi có thể tiếp tục sử dụng game. Hiển thị thông báo rõ ràng ở màn hình multiplayer và đăng nhập khi các dịch vụ đó không khả dụng.
- **Rollback bằng Infrastructure-as-Code:** Triển khai lại một phiên bản template đã biết là hoạt động tốt để khôi phục môi trường. Sử dụng cách này để phục hồi lặp lại, không dùng làm biện pháp kiểm soát chi phí (việc đó đã có budget alerts lo).
- **Phương án thủ công nếu AWS gặp sự cố:** Host phần frontend tĩnh ở một vị trí thay thế và trỏ đường link chia sẻ của nhóm tới đó, để các hoạt động marketing và thu thập phản hồi có thể tiếp tục trong khi backend được khôi phục.

### 8. Expected Outcomes (Kết quả kỳ vọng)
#### Cải tiến kỹ thuật: 
- Một phiên bản P.M.B có thể truy cập qua trình duyệt được phân phối thông qua CloudFront.
- Một backend hoạt động ổn định cho các HTTP API và giao tiếp Socket.IO real-time.
- Các workflow phòng co-op ba người chơi, bao gồm bạn bè, lời mời, quyền điều khiển của host và tính năng rejoin, có thể được kiểm thử với đúng quy mô nhóm người chơi dự kiến.
- Hệ thống lưu trữ bền vững (persistent storage) cho dữ liệu người dùng, hồ sơ, xã hội, phòng và bảng xếp hạng đã thống nhất.

#### Giá trị dài hạn
Bản phát hành trên web có thể giúp nhóm giới thiệu trò chơi, thu thập phản hồi từ người chơi trước khi phát hành chính thức và phát hiện các vấn đề về gameplay hoặc khả năng sử dụng (usability). Dữ liệu sử dụng và việc thu thập phản hồi nên được thiết kế một cách rõ ràng (một đường link/form phản hồi trong game, hoặc tích hợp sau khi ra mắt); cả hai hiện chưa được trình bày chi tiết trong các sơ đồ.
