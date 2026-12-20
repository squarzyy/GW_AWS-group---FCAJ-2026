---
title: "Triển khai Frontend trên Amazon S3"
date: 2026-12-11
weight: 4
chapter: false
pre: " <b> 5.4. </b> "
---

Phần này trình bày quy trình chuẩn bị và tải bản build của frontend P.M.B lên Amazon S3. S3 được sử dụng để lưu trữ các tệp frontend tĩnh, trong khi Amazon CloudFront phân phối website đến người dùng.

#### Chuẩn bị bản Build Frontend

Trước khi tải frontend lên S3, cần cấu hình các biến môi trường production để ứng dụng có thể giao tiếp với backend thông qua CloudFront distribution.

Cấu hình môi trường production sử dụng các giá trị sau:

| Biến môi trường | Giá trị |
| :--- | :--- |
| `VITE_API_URL` | `/api` |
| `VITE_SOCKET_URL` | `https://d33idfqhytfp33.cloudfront.net` |

Chạy lệnh build production tại thư mục frontend của dự án:

```bash
npm run build
```

Sau khi quá trình build hoàn tất, Vite tạo các tệp dành cho môi trường production trong thư mục `dist`. Các tệp này bao gồm trang chính của frontend, JavaScript bundles, stylesheets và các tài nguyên tĩnh.

#### Cấu hình S3 Bucket và Tải tệp lên

Frontend P.M.B được lưu trữ trong Amazon S3 bucket với thông tin sau:

| Cấu hình | Giá trị |
| :--- | :--- |
| Bucket name | `pmb-frontend-2026-454069074835` |
| AWS Region | `ap-southeast-1` (Singapore) |
| Block Public Access | Enabled |
| Phương thức truy cập | CloudFront Origin Access Control (OAC) |

Bucket được giữ ở chế độ private bằng cách bật S3 Block Public Access. CloudFront sử dụng Origin Access Control (OAC) để truy cập các tệp frontend mà không cần công khai bucket.

Hình ảnh bên dưới minh họa S3 bucket được sử dụng để lưu trữ frontend P.M.B.

<img width="1917" height="928" alt="s3-bucket" src="https://github.com/user-attachments/assets/f03a36fd-9e1f-4623-82da-d9612fcbd8cd" />

Các thiết lập bảo vệ quyền truy cập công khai của bucket được thể hiện bên dưới. Block Public Access được duy trì ở trạng thái bật để ngăn truy cập công khai trực tiếp vào S3 bucket.

<img width="1917" height="927" alt="s3-permissions" src="https://github.com/user-attachments/assets/f7645738-0e89-4459-a02f-9d3e5fef5112" />

Sau khi chuẩn bị bản build production, tải nội dung bên trong thư mục `dist` lên S3 bucket theo các bước sau:

1. Truy cập **Amazon S3** Console.
2. Chọn bucket `pmb-frontend-2026-454069074835`.
3. Mở tab **Objects**.
4. Chọn **Upload**.
5. Thêm nội dung bên trong thư mục `dist` trên máy tính.
6. Chọn **Upload** để bắt đầu tải tệp lên.

Các tệp bên trong `dist` cần được tải trực tiếp vào thư mục gốc của bucket. Không tải nguyên thư mục `dist` thành một thư mục con bên trong bucket.

Ngoài ra, có thể sử dụng AWS CLI tại thư mục frontend của dự án:

```bash
aws s3 sync dist/ s3://pmb-frontend-2026-454069074835/ --region ap-southeast-1
```

#### Kiểm tra quá trình Upload

Sau khi quá trình tải lên hoàn tất, truy cập tab **Objects** của S3 bucket để kiểm tra các tệp production đã được lưu trữ.

Bucket cần có tệp frontend chính `index.html` cùng các thư mục tài nguyên liên quan như JavaScript, CSS và hình ảnh.

Hình ảnh bên dưới minh họa danh sách các tệp frontend đã được tải lên S3 bucket.

<img width="1917" height="931" alt="s3-file-list" src="https://github.com/user-attachments/assets/986f92cc-44cc-47d6-86fb-3919e0293430" />

Do bucket được cấu hình ở chế độ private, việc truy cập trực tiếp URL của từng object khi không có quyền truy cập không phải là phương pháp phù hợp để kiểm tra website. Frontend sẽ được truy cập thông qua CloudFront distribution, nội dung này sẽ được trình bày trong phần tiếp theo.
