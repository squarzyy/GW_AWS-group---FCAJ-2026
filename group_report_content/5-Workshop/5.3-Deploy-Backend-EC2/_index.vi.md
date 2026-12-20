---
title: "Triển khai Backend trên Amazon EC2"
date: 2026-12-11
weight: 3
chapter: false
pre: " <b> 5.3. </b> "
---

#### Cấu hình EC2 Instance và bảo mật

Backend của P.M.B được triển khai trên Amazon EC2 sử dụng hệ điều hành **Amazon Linux 2023** tại Region `ap-southeast-1` (Singapore).

EC2 instance sử dụng cấu hình sau:

| **Cấu hình** | **Giá trị** |
| :--- | :--- |
| Instance Name | `PMB-Backend-Server` |
| Operating System | Amazon Linux 2023 |
| Instance Type | `t3.micro` |
| Instance ID | `i-02ebaeb050cc751d5` |
| VPC | `vpc-04603484b55c093e` |
| Subnet | `subnet-0b74253f8ca3cd1e9` |
| Security Group | `PMB-EC2-SG` |
| IAM Role | `PMB-EC2-Role` |
| Backend Port | `3000` |

Instance được gắn IAM Role `PMB-EC2-Role`, cung cấp các quyền cần thiết để sử dụng Systems Manager và vận hành CloudWatch Agent.

<img width="1917" height="927" alt="ec2-instance" src="https://github.com/user-attachments/assets/20f9ef38-6e95-460c-b1d4-f25404dc60f5" />

**Cấu hình Security Group**

Security Group `PMB-EC2-SG` được sử dụng để kiểm soát lưu lượng mạng đến EC2 backend. Inbound Rule cho phép lưu lượng TCP qua port `3000` từ AWS-managed CloudFront origin-facing prefix list.

Cấu hình này cho phép CloudFront chuyển tiếp các yêu cầu API và Socket.IO đến backend mà không cần mở port `3000` cho toàn bộ Internet.

EC2 instance được truy cập thông qua **AWS Systems Manager Session Manager**, do đó không cần tạo inbound SSH rule cho quy trình quản trị thông thường.

<img width="1917" height="932" alt="security-group" src="https://github.com/user-attachments/assets/191c9c57-1c8b-4b66-b557-6b3647578e89" />


#### Triển khai Backend và cấu hình Service

Backend được xây dựng bằng Node.js, Express và Socket.IO. Hệ thống xử lý các yêu cầu API và giao tiếp multiplayer theo thời gian thực của ứng dụng P.M.B.

**1. Truy cập EC2 Instance**

Mở AWS Management Console và thực hiện các bước sau:

1. Truy cập Amazon EC2 → Instances.
2. Chọn instance `PMB-Backend-Server`.
3. Chọn **Connect**.
4. Mở tab **Session Manager**.
5. Chọn **Connect** để bắt đầu phiên terminal.

<img width="1917" height="928" alt="ssm-session-1" src="https://github.com/user-attachments/assets/e9f55a2a-66da-4302-8d30-66aa96aa9b95" />

<img width="1917" height="927" alt="ssm-session-2" src="https://github.com/user-attachments/assets/5805fe13-c832-46e7-ac7c-c1b953eeed2c" />

**2. Kiểm tra môi trường Backend**

Sau khi kết nối với EC2 instance, kiểm tra phiên bản Node.js và npm đã được cài đặt:

```bash
node --version
npm --version
```

Backend đang triển khai sử dụng Node.js phiên bản `22.23.5`.

Mã nguồn dự án được lưu tại:

```bash
/home/ssm-user/pmb
```

Truy cập thư mục dự án và kiểm tra cấu trúc mã nguồn:

```bash
cd /home/ssm-user/pmb
ls
```

Tệp khởi chạy chính của backend nằm tại:

```text
server/src/server.js
```

**3. Cấu hình môi trường Backend**

Backend yêu cầu các biến môi trường để thiết lập cấu hình khi vận hành, bao gồm:

- `PORT` – Port lắng nghe của backend, được cấu hình là `3000`.
- `NODE_ENV` – Môi trường vận hành, được cấu hình là `production`.
- `MONGODB_URI` – Connection string kết nối đến MongoDB Atlas.
- `MONGODB_DB` – Tên database, được cấu hình là `pass_me_bro`.

MongoDB Atlas connection string phải được cấu hình an toàn trên EC2 instance. Không hiển thị thông tin xác thực nhạy cảm trong ảnh chụp terminal hoặc đưa chúng vào Git repository.

**4. Cấu hình Backend bằng systemd Service**

Backend được quản lý bằng `systemd` thông qua service `pmb-backend.service`. Cách cấu hình này cho phép ứng dụng chạy dưới nền và tự động khởi động lại khi service gặp lỗi hoặc EC2 instance khởi động lại.

Service sử dụng lệnh thực thi sau:

```ini
[Service]
ExecStart=/usr/bin/node /home/ssm-user/pmb/server/src/server.js
Restart=always
```

Service được cấu hình để chạy ứng dụng backend bằng Node.js runtime đã cài đặt trên instance.

Kiểm tra trạng thái service:

```bash
sudo systemctl status pmb-backend.service
```

Khởi động lại backend sau khi cập nhật cấu hình hoặc mã nguồn:

```bash
sudo systemctl restart pmb-backend.service
```

Kích hoạt service tự động khởi chạy khi EC2 instance khởi động:

```bash
sudo systemctl enable pmb-backend.service
```

<img width="1917" height="226" alt="backend-service" src="https://github.com/user-attachments/assets/cf82ee9f-237c-48b2-985c-76b41ea5f763" />

#### Kiểm tra hoạt động của Backend

Sau khi khởi chạy service, cần kiểm tra backend để xác nhận ứng dụng đang hoạt động bình thường.

**1. Kiểm tra systemd Service**

Thực hiện lệnh:

```bash
sudo systemctl status pmb-backend.service
```

Trạng thái mong đợi của service là `active (running)`.

**2. Kiểm tra Backend Health Endpoint**

Thực hiện lệnh sau ngay trên EC2 instance:

```bash
curl -i http://localhost:3000/api/health
```

Health endpoint cần trả về HTTP response thành công khi backend hoạt động bình thường và các thành phần phụ thuộc cần thiết đã sẵn sàng.

**3. Kiểm tra Backend thông qua CloudFront**

Backend được cấu hình làm origin của CloudFront distribution. Các yêu cầu API sử dụng behavior `/api/*` sẽ được chuyển tiếp đến EC2 backend.

Health endpoint sau triển khai cũng có thể được truy cập thông qua:

```text
https://d33idfqhytfp33.cloudfront.net/api/health
```

Response thành công xác nhận yêu cầu có thể đi qua CloudFront distribution và đến backend.

<img width="1917" height="316" alt="backend-health" src="https://github.com/user-attachments/assets/7c2ec69f-eb61-4b9d-b688-b8b5297f6650" />

Sau khi hoàn thành các bước kiểm tra, backend P.M.B đã sẵn sàng tiếp nhận các yêu cầu từ ứng dụng. Các phần tiếp theo sẽ trình bày cách lưu trữ frontend trên Amazon S3 và cấu hình Amazon CloudFront để kết nối frontend với backend.
