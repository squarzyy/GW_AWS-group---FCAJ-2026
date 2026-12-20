---
title: "Tích hợp hệ thống và kiểm thử"
date: 2024-01-01
weight: 7
chapter: false
pre: " <b> 5.7. </b> "
---

Phần này kiểm tra khả năng tích hợp giữa Frontend, Backend và các thành phần giám sát của hệ thống P.M.B sau khi triển khai. Nội dung kiểm thử tập trung vào khả năng truy cập Frontend, kết nối API, giao tiếp thời gian thực và ghi nhận hoạt động Backend.

### 1. Kiểm tra kết nối Frontend và API

Frontend được lưu trữ trong Amazon S3 và phân phối thông qua Amazon CloudFront.

Mở tên miền CloudFront trên trình duyệt:

`https://d33idfqhytfp33.cloudfront.net`

Kiểm tra giao diện P.M.B có tải thành công hay không. Sau đó truy cập API kiểm tra trạng thái Backend:

`https://d33idfqhytfp33.cloudfront.net/api/health`

Nếu health check thành công, điều đó xác nhận request có thể đi qua CloudFront đến Backend.

![Giao diện trang chủ P.M.B](/images/5-Workshop/5.7-System-Integration-and-Testing/frontend-homepage.png)

![Kiểm tra trạng thái Backend API](/images/5-Workshop/5.7-System-Integration-and-Testing/api-health-check.png)

### 2. Kiểm thử Socket.IO và chế độ Multiplayer

P.M.B sử dụng Socket.IO để hỗ trợ giao tiếp thời gian thực giữa người chơi và Backend.

Quá trình kiểm thử tập trung vào các luồng Multiplayer chính:

- Kết nối người chơi đến Backend.
- Tạo phòng và tham gia phòng chơi.
- Xác nhận trạng thái sẵn sàng và bắt đầu trò chơi.
- Kiểm tra các thao tác trong game như ném bóng và thu thập ngôi sao.
- Xác minh Backend nhận và xử lý các sự kiện trong trò chơi.

Các bước này giúp kiểm tra khả năng giao tiếp giữa trò chơi chạy trên trình duyệt và Socket.IO Backend.

![Giao diện chơi Multiplayer của P.M.B](/images/5-Workshop/5.7-System-Integration-and-Testing/multiplayer-gameplay.png)

### 3. Kiểm tra Log trên CloudWatch

Amazon CloudWatch Logs được sử dụng để theo dõi hoạt động của Backend trong quá trình tích hợp và kiểm thử.

Log Group `/pmb/backend` thu thập log từ systemd unit `pmb-backend.service`. Log Stream ghi nhận các hoạt động như khởi tạo Backend, người chơi kết nối, hoạt động của phòng chơi và các sự kiện trong game.

Việc kiểm tra các sự kiện này giúp xác minh Backend đang hoạt động và xử lý các tương tác Multiplayer.

![Log kiểm thử Backend trên CloudWatch](/images/5-Workshop/5.7-System-Integration-and-Testing/cloudwatch-test-logs.png)

Các bài kiểm thử tích hợp giúp xác minh cách Frontend, Backend và các thành phần giám sát phối hợp với nhau trong hệ thống P.M.B.