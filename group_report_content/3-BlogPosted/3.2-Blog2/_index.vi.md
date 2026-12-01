---
title: "Blog 2"
date: 2026-11-17
weight: 2
chapter: false
pre: " <b> 3.2. </b> "
---

# Tối ưu chi phí lưu trữ trên AWS với Amazon S3 Lifecycle: Khi dữ liệu cũ vẫn khiến hóa đơn tăng

## 1. Giới thiệu bài viết

Bài viết nghiên cứu phương pháp tối ưu chi phí lưu trữ dữ liệu trên Amazon Web Services (AWS) thông qua tính năng Amazon S3 Lifecycle. Đây là một giải pháp hỗ trợ quản lý vòng đời dữ liệu tự động, đặc biệt phù hợp với các ứng dụng thường xuyên tạo ra dữ liệu nhưng có nhu cầu truy cập giảm dần theo thời gian.

Trong quá trình vận hành hệ thống Backend, những dữ liệu như Logs, báo cáo và bản sao lưu có thể tiếp tục được lưu trữ dù không còn sử dụng thường xuyên. Nếu tất cả Objects đều được duy trì trong S3 Standard, chi phí lưu trữ có thể tăng theo dung lượng dữ liệu tích lũy.

Từ vấn đề này, bài viết tìm hiểu cách sử dụng S3 Lifecycle Rules để điều chỉnh phương thức lưu trữ theo tuổi của Object, đồng thời xem xét các yếu tố về chi phí, khả năng truy xuất và chính sách lưu giữ dữ liệu.

## 2. Nội dung nghiên cứu

### 2.1. Cơ chế quản lý vòng đời dữ liệu trong Amazon S3

Nội dung đầu tiên giới thiệu Amazon S3 Lifecycle và cách dịch vụ tự động quản lý Objects thông qua những quy tắc được cấu hình trước.

Thay vì di chuyển hoặc xóa dữ liệu thủ công, người quản trị có thể thiết lập Lifecycle Rules để chuyển Objects sang Storage Class phù hợp hoặc áp dụng Expiration khi dữ liệu không còn cần thiết.

Các thành phần và lớp lưu trữ được nghiên cứu bao gồm:

* Amazon S3 Bucket.
* S3 Standard.
* S3 Standard-IA.
* S3 Glacier Flexible Retrieval.
* S3 Lifecycle Rules.

Một chính sách minh họa có thể giữ dữ liệu mới trong S3 Standard, chuyển sang Standard-IA sau 30 ngày, tiếp tục chuyển sang Glacier Flexible Retrieval sau 90 ngày và áp dụng Expiration sau 365 ngày.

Các mốc chuyển đổi được xác định theo tuổi của Object. Việc áp dụng chính sách cần tính đến yêu cầu lưu trữ, khả năng truy xuất và những giới hạn của từng Storage Class.

![Sơ đồ quản lý vòng đời dữ liệu với Amazon S3 Lifecycle](architecture2.png)

<p align="center"><em>Hình 2: Sơ đồ minh họa cơ chế quản lý vòng đời dữ liệu bằng Amazon S3 Lifecycle.</em></p>

### 2.2. Tối ưu chi phí thông qua Storage Classes

Bài viết tiếp tục phân tích sự khác biệt giữa các Storage Classes và những yếu tố ảnh hưởng đến tổng chi phí lưu trữ trên Amazon S3.

Việc chuyển dữ liệu ít truy cập sang Standard-IA hoặc Glacier Flexible Retrieval có thể giúp giảm chi phí lưu trữ. Tuy nhiên, lựa chọn Storage Class có đơn giá thấp hơn không đồng nghĩa với việc tổng chi phí luôn giảm.

Một số yếu tố cần cân nhắc gồm:

* Storage Costs.
* Data Retrieval Fees.
* Lifecycle Transition Requests.
* Minimum Storage Duration.
* S3 Versioning.

Đối với dữ liệu cần truy xuất thường xuyên hoặc yêu cầu phản hồi nhanh, việc chuyển sang lớp lưu trữ dài hạn có thể không phù hợp.

Ngoài ra, khi S3 Versioning được kích hoạt, các phiên bản Object cũ có thể tiếp tục chiếm dung lượng nếu không có chính sách quản lý riêng.

### 2.3. Ứng dụng và giám sát Amazon S3 Lifecycle

Trong hệ thống Backend, S3 Lifecycle có thể được sử dụng để quản lý các nhóm dữ liệu có đặc điểm truy cập và thời gian lưu giữ khác nhau, chẳng hạn như Logs, Reports và Backups.

Thông qua Object Keys và Prefixes, người quản trị có thể tổ chức dữ liệu và xác định phạm vi áp dụng Lifecycle Rules mà không cần xây dựng thêm Lambda Function hoặc các tác vụ định kỳ để thực hiện chuyển đổi Storage Class.

Bên cạnh việc thiết lập chính sách, bài viết còn nghiên cứu các công cụ hỗ trợ theo dõi và đánh giá hiệu quả sử dụng tài nguyên:

* Amazon S3 Storage Lens.
* Amazon CloudWatch.
* AWS Cost Explorer.
* S3 Intelligent-Tiering.

Các công cụ giám sát và phân tích chi phí giúp xác định xu hướng lưu trữ, mức sử dụng tài nguyên và những thay đổi về chi phí theo thời gian.

Qua đó, việc tối ưu Amazon S3 cần được thực hiện dựa trên đặc điểm dữ liệu và nhu cầu thực tế thay vì chỉ lựa chọn lớp lưu trữ có mức giá thấp nhất.

## 3. Kiến thức rút ra

Quá trình nghiên cứu Amazon S3 Lifecycle giúp làm rõ mối quan hệ giữa vòng đời dữ liệu, tần suất truy cập và chi phí lưu trữ trong môi trường Cloud Computing.

Bài viết cho thấy việc thiết kế Lifecycle Rules phù hợp có thể hỗ trợ tự động hóa công tác quản lý Objects và hạn chế các thao tác thủ công trong quá trình vận hành hệ thống Backend.

Đồng thời, các yếu tố như phí truy xuất, thời gian lưu trữ tối thiểu, S3 Versioning và yêu cầu lưu giữ dữ liệu cần được đánh giá trước khi áp dụng chính sách chuyển đổi hoặc xóa Objects.

Những kiến thức này góp phần hình thành phương pháp quản lý tài nguyên AWS hiệu quả hơn, đặc biệt đối với các ứng dụng tạo ra lượng lớn dữ liệu cần lưu trữ và sử dụng trong thời gian dài.

**Nguồn tham khảo:**
1. AWS Documentation – Managing the lifecycle of objects - <https://docs.aws.amazon.com/AmazonS3/latest/userguide/object-lifecycle-mgmt.html?fbclid=IwY2xjawV7MWtleHRuA2FlbQIxMABwZG9mAWJyaWQRMVRQWk1ZY096VXk2Y1VMZDBzcnRjBmFwcF9pZBAyMjIwMzkxNzg4MjAwODkyAAEf8qzp5Rp1tAd6AqmZaUritWAWKMJdgqFzkYW79_AXEnymiv2nYcNDkMj_nJY_aem_sTSj4el7Kpn-YDuqXUYGBQ>
2. AWS Documentation – Transitioning objects using Amazon S3 Lifecycle - <https://docs.aws.amazon.com/AmazonS3/latest/userguide/lifecycle-transition-general-considerations.html?fbclid=IwY2xjawV7MZhleHRuA2FlbQIxMABwZG9mAWJyaWQRMVRQWk1ZY096VXk2Y1VMZDBzcnRjBmFwcF9pZBAyMjIwMzkxNzg4MjAwODkyAAEfcM3-3AF7jBFEGyy1sZ1_bW780VQlgPcSzpghUEpeGfOrmyRG0e-7421Pe2I_aem_qIPZbgwMmXhCOD3QaP7ZDw>
3. AWS Documentation – Expiring objects - <https://docs.aws.amazon.com/AmazonS3/latest/userguide/lifecycle-expire-general-considerations.html?fbclid=IwY2xjawV7Ma1leHRuA2FlbQIxMABwZG9mAWJyaWQRMVRQWk1ZY096VXk2Y1VMZDBzcnRjBmFwcF9pZBAyMjIwMzkxNzg4MjAwODkyAAEfRMjA5jcuKYewmJNCfjucJ3OymXk7Hnnb5xGXTCiToOTEu6LuGWQfbj0-D2Y_aem_0FzW7ABz8t6zAROJGh2eqQ>
4. AWS Documentation – Understanding and managing Amazon S3 storage classes - <https://docs.aws.amazon.com/AmazonS3/latest/userguide/storage-class-intro.html?fbclid=IwY2xjawV7McNleHRuA2FlbQIxMABwZG9mAWJyaWQRMVRQWk1ZY096VXk2Y1VMZDBzcnRjBmFwcF9pZBAyMjIwMzkxNzg4MjAwODkyAAEfRQwpPYPtwD9ucWS-VYATiS5JwOwtCwJB6DuTeuZPu0rNOJfnQSkCF-ze36c_aem_SI66gPChLNVyxWqqfN1mkQ>
5. AWS – Amazon S3 Pricing - <https://aws.amazon.com/s3/pricing/?fbclid=IwY2xjawV7Md1leHRuA2FlbQIxMABwZG9mAWJyaWQRMVRQWk1ZY096VXk2Y1VMZDBzcnRjBmFwcF9pZBAyMjIwMzkxNzg4MjAwODkyAAEfpb-eyLFJpuieWEE3b2DoG2vdtApURe1BFa68plOhj01oziVrzSEbi-sT0xM_aem_4qPKPppcpYtBj1pm_3cChg>
6. AWS Documentation – Amazon S3 Storage Lens - <https://docs.aws.amazon.com/AmazonS3/latest/userguide/storage_lens.html?fbclid=IwY2xjawV7MfhleHRuA2FlbQIxMABwZG9mAWJyaWQRMVRQWk1ZY096VXk2Y1VMZDBzcnRjBmFwcF9pZBAyMjIwMzkxNzg4MjAwODkyAAEfcM3-3AF7jBFEGyy1sZ1_bW780VQlgPcSzpghUEpeGfOrmyRG0e-7421Pe2I_aem_qIPZbgwMmXhCOD3QaP7ZDw>

**Hình ảnh:**
<img width="960" height="510" alt="907267605_122108145753531043_7391043377569632019_n" src="https://github.com/user-attachments/assets/dc89ce2a-d715-4fa2-a73a-0475d5351f7e" />


**Link bài viết:**
<https://www.facebook.com/groups/awsstudygroupfcj/posts/2339521420146150/>
