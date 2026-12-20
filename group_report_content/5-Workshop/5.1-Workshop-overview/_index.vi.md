---
title: "Giới thiệu"
date: 2026-12-11
weight: 1
chapter: false
pre: " <b> 5.1. </b> "
---

#### Tổng quan về Workshop

Workshop này giới thiệu quá trình triển khai thực tế trò chơi nhiều người chơi **Pass Me Bro (P.M.B)** trên nền tảng Amazon Web Services (AWS).

Dự án sử dụng kết hợp các dịch vụ AWS để lưu trữ frontend, vận hành backend, phân phối nội dung ứng dụng và giám sát hoạt động của hệ thống. Kiến trúc triển khai được thiết kế nhằm hỗ trợ chức năng multiplayer theo thời gian thực của P.M.B, đồng thời giữ cho hệ thống đơn giản và phù hợp với phạm vi MVP.

Các dịch vụ AWS chính được sử dụng trong Workshop bao gồm:

- **Amazon S3** – Lưu trữ các tệp của ứng dụng frontend.
- **Amazon CloudFront** – Phân phối nội dung frontend và định tuyến các yêu cầu API, Socket.IO đến backend.
- **Amazon EC2** – Vận hành ứng dụng backend Node.js.
- **AWS Identity and Access Management (IAM)** – Quản lý quyền truy cập đối với các tài nguyên AWS.
- **AWS Systems Manager** – Cung cấp phương thức truy cập an toàn đến EC2 thông qua Session Manager.
- **Amazon CloudWatch** – Giám sát các chỉ số EC2 và thu thập nhật ký hoạt động của backend.

Ngoài ra, ứng dụng sử dụng **MongoDB Atlas** làm dịch vụ cơ sở dữ liệu bên ngoài AWS.

#### Tổng quan kiến trúc AWS

Hệ thống P.M.B được triển khai tại AWS Region `ap-southeast-1` (Singapore).

Ứng dụng frontend được build và tải lên Amazon S3. Amazon CloudFront sử dụng bucket này làm origin để phân phối nội dung ứng dụng đến người dùng.

Đối với giao tiếp với backend, CloudFront chuyển tiếp các yêu cầu có đường dẫn `/api/*` và `/socket.io/*` đến backend origin chạy trên Amazon EC2. EC2 vận hành ứng dụng Node.js và kết nối với MongoDB Atlas để quản lý dữ liệu ứng dụng cũng như các phiên chơi multiplayer.

AWS Systems Manager Session Manager được sử dụng để truy cập EC2 mà không cần mở kết nối SSH trực tiếp. IAM quản lý các quyền cần thiết cho EC2 và những dịch vụ AWS liên quan.

Amazon CloudWatch giám sát các chỉ số hiệu năng của EC2 và thu thập nhật ký backend thông qua CloudWatch Agent.

Sơ đồ dưới đây minh họa kiến trúc triển khai AWS của dự án P.M.B:

<img width="3415" height="2099" alt="architecture" src="https://github.com/user-attachments/assets/81327620-ae00-454a-9cb5-e17d51a32e51" />
