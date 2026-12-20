---
title: "Workshop"
date: 2026-12-11
weight: 5
chapter: false
pre: " <b> 5. </b> "
---

#### Tổng quan

Workshop này trình bày quá trình triển khai thực tế trò chơi nhiều người chơi **Pass Me Bro (P.M.B)** trên nền tảng Amazon Web Services (AWS).

Nội dung tập trung vào việc triển khai ứng dụng frontend trên **Amazon S3**, triển khai ứng dụng backend trên **Amazon EC2** và cấu hình **Amazon CloudFront** để phân phối nội dung frontend cũng như định tuyến các yêu cầu đến backend. Bên cạnh đó, Workshop giới thiệu cách sử dụng **AWS Systems Manager** để truy cập EC2 an toàn, **AWS Identity and Access Management (IAM)** để quản lý quyền truy cập và **Amazon CloudWatch** để giám sát hệ thống, thu thập nhật ký hoạt động của backend.

Các nội dung được xây dựng dựa trên kiến trúc triển khai thực tế của dự án P.M.B tại Region `ap-southeast-1` (Singapore).

#### Nội dung

1. [Giới thiệu](5.1-Introduction/)
2. [Chuẩn bị môi trường và tài nguyên](5.2-Environment-and-Resource-Preparation/)
3. [Triển khai Backend trên Amazon EC2](5.3-Deploy-Backend-EC2/)
4. [Lưu trữ Frontend trên Amazon S3](5.4-Host-Frontend-S3/)
5. [Cấu hình Amazon CloudFront](5.5-Configure-CloudFront/)
6. [Cấu hình giám sát bằng Amazon CloudWatch](5.6-Configure-CloudWatch/)
7. [Tích hợp và kiểm thử hệ thống](5.7-System-Integration-and-Testing/)
8. [Dọn dẹp tài nguyên và quản lý chi phí](5.8-Cleanup-and-Cost-Management/)
