---
title: "Blog 3"
date: 2026-11-24
weight: 3
chapter: false
pre: " <b> 3.3. </b> "
---

# KIỂM SOÁT TRUY CẬP AN TOÀN THEO NGUYÊN TẮC ÍT ĐẶC QUYỀN NHẤT VỚI AWS IAM

Khi mới bắt đầu làm quen với AWS, nhiều người mới thường có xu hướng gán `AdministratorAccess` cho mọi người dùng hoặc ứng dụng để "chạy cho nhanh và tránh lỗi quyền truy cập". Tuy nhiên, trong môi trường production, đây là một trong những rủi ro bảo mật lớn nhất. Giải pháp tiêu chuẩn để giảm thiểu vấn đề này là áp dụng **Nguyên tắc Ít đặc quyền nhất (Principle of Least Privilege)** bằng AWS IAM.

### 1. Nguyên tắc Ít đặc quyền nhất là gì?

Nói một cách đơn giản: **Chỉ cấp đúng những quyền cần thiết để một người dùng hoặc dịch vụ thực hiện nhiệm vụ được giao — không nhiều hơn, không ít hơn.**

**Ví dụ:**
- Một ứng dụng chạy trên EC2 chỉ cần đọc ảnh từ một S3 bucket cụ thể → chỉ cấp quyền `s3:GetObject` trên đúng bucket đó, thay vì gán `AmazonS3FullAccess` cho toàn bộ tài khoản.
- Một thực tập sinh chỉ cần xem log để debug → chỉ cấp quyền đọc (read-only) cho CloudWatch Logs thay vì quyền xóa hoặc chỉnh sửa hạ tầng.

Nếu thông tin xác thực của tài khoản hoặc ứng dụng bị lộ, phạm vi ảnh hưởng tiềm tàng (blast radius) sẽ được giới hạn chặt chẽ trong mức tối thiểu.

### 2. Cách áp dụng hiệu quả Nguyên tắc Ít đặc quyền nhất trong AWS IAM

Bạn có thể bắt đầu áp dụng nguyên tắc này ngay lập tức thông qua bốn thực hành cốt lõi sau:

- **Dùng IAM Roles thay vì mã hóa cứng Access Keys:** Khi ứng dụng trên EC2 hoặc Lambda cần tương tác với các dịch vụ như S3 hoặc DynamoDB, hãy gán IAM Role cho tài nguyên tính toán. AWS sẽ tự động cấp phát và luân chuyển thông tin xác thực tạm thời, loại bỏ nguy cơ lộ Access Keys trong mã nguồn hoặc file cấu hình.
- **Quản lý quyền thông qua IAM Groups:** Thay vì gán lẻ từng policy cho từng người dùng riêng lẻ, hãy gom người dùng vào các nhóm theo vai trò (ví dụ: `Developers`, `Testers`, `ReadOnly-Audit`) để đơn giản hóa việc quản lý và thu hồi quyền.
- **Thu hẹp phạm vi trong IAM Policies:** Khi viết hoặc chọn policy, hãy chú ý kỹ đến ba thành phần chính:
  - **Action:** Chỉ định rõ các hành động được phép (ví dụ: `s3:GetObject`, `s3:PutObject` thay vì `s3:*`).
  - **Resource:** Chỉ định chính xác ARN của tài nguyên mục tiêu thay vì dùng ký tự đại diện `*` (tất cả tài nguyên).
  - **Condition (khi cần thiết):** Thêm các lớp bảo vệ bổ sung, chẳng hạn như giới hạn truy cập theo dải IP cụ thể hoặc bắt buộc Xác thực đa yếu tố (MFA).
- **Định kỳ rà soát và gỡ bỏ các quyền không sử dụng:** Sử dụng **IAM Access Analyzer** (hoặc tab *Last Accessed* trong bảng điều khiển IAM) để phát hiện các người dùng hoặc role đang giữ những quyền không dùng tới trong nhiều tháng, sau đó thu gọn lại cho khớp với thực tế sử dụng.

### 3. Các thực hành bảo mật đi kèm quan trọng

- **Không dùng tài khoản Root cho tác vụ hằng ngày:** Bật MFA cho người dùng Root, lưu trữ thông tin đăng nhập an toàn và sử dụng các IAM user hoặc role được phân quyền phù hợp cho vận hành hằng ngày.
- **Bật MFA cho tất cả IAM Users:** Thêm một lớp xác thực bổ sung giúp giảm đáng kể nguy cơ chiếm đoạt tài khoản nếu mật khẩu vô tình bị lộ.

### Tóm tắt

Áp dụng Nguyên tắc Ít đặc quyền nhất không làm hệ thống của bạn khó quản lý hơn; ngược lại, nó mang lại khả năng quan sát rõ ràng và kiểm soát chặt chẽ ai đang làm gì trong tài khoản AWS của bạn. Việc hình thành thói quen cấp quyền "vừa đủ" ngay từ những bài thực hành đầu tiên sẽ tạo nền tảng vững chắc cho suốt hành trình làm việc với Cloud của bạn.

**Tài liệu tham khảo:**
1. AWS Well-Architected Framework, SEC03-BP02: Cấp quyền truy cập theo nguyên tắc ít đặc quyền nhất — <https://docs.aws.amazon.com/wellarchitected/latest/security-pillar/sec_permissions_least_privileges.html>
2. AWS IAM FAQs, Quyền theo nguyên tắc ít đặc quyền nhất là gì? — <https://aws.amazon.com/iam/faqs/>
3. AWS IAM User Guide, IAM roles — <https://docs.aws.amazon.com/IAM/latest/UserGuide/id_roles.html>
4. AWS Service Authorization Reference, Actions, resources, and condition keys — <https://docs.aws.amazon.com/service-authorization/latest/reference/reference_policies_actions-resources-contextkeys.html>

**Hình ảnh:**
<img width="955" height="540" alt="image" src="https://github.com/user-attachments/assets/9eecce7d-14d8-431e-83db-1f04d5b46517" />

**Link bài viết:**
<https://www.facebook.com/share/153tbhDi7kk/?>
