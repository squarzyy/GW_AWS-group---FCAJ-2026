---
title: "Cấu hình giám sát CloudWatch"
date: 2026-12-11
weight: 6
chapter: false
pre: " <b> 5.6. </b> "
---

Amazon CloudWatch được sử dụng để giám sát Backend P.M.B đang chạy trên Amazon EC2. Dịch vụ này thu thập application logs và cung cấp các chỉ số giám sát cơ bản của EC2, giúp nhóm theo dõi hoạt động của Backend và phát hiện các vấn đề có thể xảy ra trong quá trình vận hành.

#### Cấu hình CloudWatch Agent

Amazon CloudWatch Agent được cài đặt và cấu hình trên EC2 instance của P.M.B để thu thập application logs từ systemd unit `pmb-backend.service`.

Agent sử dụng cấu hình sau:

| Cấu hình | Giá trị |
| :--- | :--- |
| Agent | Amazon CloudWatch Agent |
| EC2 instance | `PMB-Backend-Server` |
| AWS Region | `ap-southeast-1` |
| Log source | `pmb-backend.service` |
| Log group | `/pmb/backend` |
| Log stream | `{instance_id}` |
| Log retention | 7 ngày |

EC2 instance sử dụng IAM Role `PMB-EC2-Role`, trong đó có managed policy `CloudWatchAgentServerPolicy`. Policy này cho phép CloudWatch Agent gửi dữ liệu giám sát và log lên CloudWatch.

Agent thu thập log từ systemd journal của `pmb-backend.service` và chuyển tiếp dữ liệu đến log group `/pmb/backend`.

<img width="1917" height="931" alt="cloudwatch-agent" src="https://github.com/user-attachments/assets/20a5a8ec-d702-408a-bf27-86d69dbd7e62" />

#### CloudWatch Logs

Amazon CloudWatch Logs lưu trữ application logs được thu thập từ Backend P.M.B.

Log group `/pmb/backend` được cấu hình thời gian lưu trữ là 7 ngày. Log stream sử dụng EC2 instance ID để xác định nguồn phát sinh log.

<img width="1917" height="927" alt="cloudwatch-log-group" src="https://github.com/user-attachments/assets/fc77e2b1-df70-4add-b1ac-27edfb9a0309" />

Các log được thu thập bao gồm thông báo khởi động Backend, quá trình khởi tạo Room Manager và các sự kiện multiplayer của ứng dụng. Những dữ liệu này giúp kiểm tra hoạt động của Backend và hỗ trợ xử lý sự cố khi ứng dụng phát sinh hành vi bất thường.

<img width="1917" height="927" alt="cloudwatch-log-stream" src="https://github.com/user-attachments/assets/3fdce224-cc3e-404e-a3b1-1631d998ccaa" />

#### EC2 Monitoring Metrics

Amazon CloudWatch cũng cung cấp các chỉ số giám sát cơ bản cho EC2 instance chạy Backend P.M.B.

Các chỉ số này giúp theo dõi mức sử dụng tài nguyên và trạng thái hoạt động của instance. Người dùng có thể truy cập chúng thông qua phần Monitoring của EC2 instance hoặc CloudWatch Metrics console.

Trong phạm vi MVP hiện tại, hệ thống sử dụng Basic Monitoring mà không bật Detailed Monitoring hoặc tạo thêm Dashboard và Alarms.

Thông qua CloudWatch Logs và các chỉ số giám sát EC2, nhóm có thể kiểm tra hoạt động của Backend và theo dõi instance mà không cần truy cập trực tiếp vào máy chủ mỗi khi muốn xem log.

<img width="1917" height="931" alt="ec2-monitoring" src="https://github.com/user-attachments/assets/cc57f410-0b68-4ef9-a17e-cfa68da359e2" />
