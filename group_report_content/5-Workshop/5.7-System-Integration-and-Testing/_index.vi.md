---
title: "Tích hợp hệ thống và kiểm thử"
date: 2026-12-11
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

<img width="1917" height="1078" alt="frontend-homepage" src="https://github.com/user-attachments/assets/9e6028fa-cadb-4cda-a54d-5c58157a0795" />

<img width="1917" height="1078" alt="api-health-check" src="https://github.com/user-attachments/assets/8273237b-8b45-4659-a98b-369c06c92b25" />

### 2. Kiểm thử Socket.IO và chế độ Multiplayer

P.M.B sử dụng Socket.IO để hỗ trợ giao tiếp thời gian thực giữa người chơi và Backend.

Quá trình kiểm thử tập trung vào các luồng Multiplayer chính:

- Kết nối người chơi đến Backend.
- Tạo phòng và tham gia phòng chơi.
- Xác nhận trạng thái sẵn sàng và bắt đầu trò chơi.
- Kiểm tra các thao tác trong game như ném bóng và thu thập ngôi sao.
- Xác minh Backend nhận và xử lý các sự kiện trong trò chơi.

Các bước này giúp kiểm tra khả năng giao tiếp giữa trò chơi chạy trên trình duyệt và Socket.IO Backend.

<img width="1917" height="1078" alt="multiplayer-gameplay" src="https://github.com/user-attachments/assets/f02c2f96-010d-49bd-a8cb-48ec2c513bc1" />

### 3. Kiểm tra Log trên CloudWatch

Amazon CloudWatch Logs được sử dụng để theo dõi hoạt động của Backend trong quá trình tích hợp và kiểm thử.

Log Group `/pmb/backend` thu thập log từ systemd unit `pmb-backend.service`. Log Stream ghi nhận các hoạt động như khởi tạo Backend, người chơi kết nối, hoạt động của phòng chơi và các sự kiện trong game.

Việc kiểm tra các sự kiện này giúp xác minh Backend đang hoạt động và xử lý các tương tác Multiplayer.

<img width="1917" height="928" alt="cloudwatch-test-logs" src="https://github.com/user-attachments/assets/7a25139d-0ed5-47a5-9c4f-59ced5964653" />

Các bài kiểm thử tích hợp giúp xác minh cách Frontend, Backend và các thành phần giám sát phối hợp với nhau trong hệ thống P.M.B.
