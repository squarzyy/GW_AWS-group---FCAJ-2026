---
title: "Cấu hình Amazon CloudFront"
date: 2026-12-11
weight: 5
chapter: false
pre: " <b> 5.5. </b> "
---

Phần này trình bày cách cấu hình Amazon CloudFront để phân phối giao diện P.M.B và định tuyến các request đến Backend trên Amazon EC2. CloudFront cung cấp một HTTPS endpoint duy nhất để người dùng truy cập giao diện, API và các chức năng multiplayer thời gian thực của ứng dụng.

#### Cấu hình CloudFront Distribution

Ứng dụng P.M.B sử dụng một CloudFront Distribution có tên `PMB-Frontend-Distribution`.

Distribution được cấu hình với các thông tin sau:

| Cấu hình | Giá trị |
| :--- | :--- |
| Distribution ID | `E34HULIZ21T6DG` |
| Distribution domain name | `d33idfqhytfp33.cloudfront.net` |
| Price class | Use all edge locations (best performance) |
| Supported HTTP versions | HTTP/2, HTTP/1.1, HTTP/1.0 |
| Default root object | `index.html` |
| Billing | Pay-as-you-go |
| Standard logging | Off |
| Cookie logging | Off |

Default root object được thiết lập là `index.html`, cho phép người dùng truy cập giao diện thông qua domain của Distribution. Cả ba Cache Behaviors đều sử dụng chính sách `Redirect HTTP to HTTPS`, đảm bảo các request HTTP được chuyển hướng sang HTTPS.

<img width="1917" height="930" alt="cloudfront-overview" src="https://github.com/user-attachments/assets/83ec6b27-f180-4c85-86ed-451949042720" />

#### Cấu hình Origins

CloudFront sử dụng hai Origins để lấy nội dung từ hạ tầng của P.M.B.

| Origin | Origin domain | Chức năng |
| :--- | :--- | :--- |
| Amazon S3 | `pmb-frontend-2026-454069074835.s3.ap-southeast-1.amazonaws.com` | Lưu trữ và phân phối các tệp frontend tĩnh. |
| Amazon EC2 | `ec2-3-1-91-44.ap-southeast-1.compute.amazonaws.com` | Xử lý các request API và kết nối Socket.IO. |

S3 Origin sử dụng Origin Access Control (OAC) với ID `EQL882UXFBEVA`. Cấu hình này cho phép CloudFront truy cập các object trong S3 bucket riêng tư mà không cần bật quyền truy cập công khai.

EC2 Origin trỏ đến máy chủ Backend của P.M.B, nơi ứng dụng Node.js chạy trên port `3000`.

Distribution không sử dụng Origin Groups. CloudFront lựa chọn Origin phù hợp dựa trên đường dẫn của request và Cache Behavior tương ứng.

<img width="1917" height="927" alt="cloudfront-origins" src="https://github.com/user-attachments/assets/b9a32267-d62d-4eed-bd1c-83f989e27968" />

#### Cấu hình Cache Behaviors và định tuyến Request

CloudFront sử dụng Cache Behaviors để xác định Origin nhận request và cách nội dung được cache.

Distribution của P.M.B có ba Cache Behaviors:

| Precedence | Path pattern | Origin | Cache policy |
| :--- | :--- | :--- | :--- |
| 0 | `/api/*` | `PMB-Backend-EC2-Origin` | `Managed-CachingDisabled` |
| 1 | `/socket.io/*` | `PMB-Backend-EC2-Origin` | `Managed-CachingDisabled` |
| 2 | Default (`*`) | S3 Origin | `Managed-CachingOptimized` |

Cả ba Behaviors đều sử dụng chính sách `Redirect HTTP to HTTPS` cho Viewer Protocol Policy.

Đối với `/api/*` và `/socket.io/*`, Origin Request Policy được cấu hình là `Managed-AllViewerExceptHostHeader`. Chính sách này chuyển tiếp thông tin request từ người dùng đến EC2 Origin, ngoại trừ Host header ban đầu. Cache được tắt cho cả hai Behaviors nhằm đảm bảo các request API và giao tiếp thời gian thực được chuyển tiếp đến Backend thay vì lấy dữ liệu từ CloudFront cache.

Default Behavior định tuyến tất cả các request còn lại đến S3 Origin. Behavior này sử dụng Cache Policy `Managed-CachingOptimized` để cải thiện tốc độ phân phối các tài nguyên frontend tĩnh như JavaScript, CSS và hình ảnh.

Không có Response Headers Policy nào được cấu hình cho ba Behaviors này.

<img width="1917" height="930" alt="cloudfront-behaviors" src="https://github.com/user-attachments/assets/e85d6ddb-4c51-4daf-9939-58b4bc3b5fc0" />

Với cấu hình trên, CloudFront cung cấp một HTTPS endpoint thống nhất cho ứng dụng P.M.B. Các tệp frontend tĩnh được phân phối từ Amazon S3, trong khi các request API và Socket.IO được chuyển tiếp đến Backend chạy trên Amazon EC2.
