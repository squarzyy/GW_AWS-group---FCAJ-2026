---
title: "Host Frontend on Amazon S3"
date: 2026-12-11
weight: 4
chapter: false
pre: " <b> 5.4. </b> "
---

This section describes how to prepare and upload the P.M.B frontend build to Amazon S3. The S3 bucket stores the static frontend files, while Amazon CloudFront delivers the website to users.

#### Frontend Build Preparation

Before uploading the frontend, configure the production environment variables so the application can communicate with the backend through the CloudFront distribution.

The production environment uses the following settings:

| Variable | Value |
| :--- | :--- |
| `VITE_API_URL` | `/api` |
| `VITE_SOCKET_URL` | `https://d33idfqhytfp33.cloudfront.net` |

Run the production build command from the frontend project directory:

```bash
npm run build
```

After the build completes, Vite generates the production files in the `dist` directory. These files include the frontend entry point, JavaScript bundles, stylesheets, and static assets.

#### S3 Bucket Configuration and File Upload

The P.M.B frontend is hosted in the following Amazon S3 bucket:

| Configuration | Value |
| :--- | :--- |
| Bucket name | `pmb-frontend-2026-454069074835` |
| AWS Region | `ap-southeast-1` (Singapore) |
| Block Public Access | Enabled |
| Access method | CloudFront Origin Access Control (OAC) |

The bucket remains private by keeping S3 Block Public Access enabled. CloudFront uses Origin Access Control (OAC) to access the frontend files without requiring public access to the bucket.

The following screenshot shows the S3 bucket used to host the P.M.B frontend.

<img width="1917" height="928" alt="s3-bucket" src="https://github.com/user-attachments/assets/64095d49-990b-44e5-a082-55a1e3722942" />

The bucket's public access protection settings are shown below. Block Public Access remains enabled to prevent direct public access to the S3 bucket.

<img width="1917" height="927" alt="s3-permissions" src="https://github.com/user-attachments/assets/fd53ff8b-33de-4f62-928a-fedee6c45ca6" />

After preparing the production build, upload the contents of the local `dist` directory to the S3 bucket:

1. Open the **Amazon S3** console.
2. Select the `pmb-frontend-2026-454069074835` bucket.
3. Open the bucket's **Objects** tab.
4. Select **Upload**.
5. Add the contents of the local `dist` directory.
6. Select **Upload** to transfer the files.

The contents of `dist` should be uploaded directly to the bucket root. Do not upload the `dist` folder itself as an additional nested directory.

Alternatively, use AWS CLI from the frontend project directory:

```bash
aws s3 sync dist/ s3://pmb-frontend-2026-454069074835/ --region ap-southeast-1
```

#### Upload Verification

After the upload completes, open the S3 bucket's **Objects** tab and verify that the production files are present.

The bucket should contain the frontend entry file `index.html` and its associated asset directories, such as JavaScript, CSS, and image files.

<img width="1917" height="931" alt="s3-file-list" src="https://github.com/user-attachments/assets/0c2cff78-f3d4-4321-8570-6989f63d1a73" />

Because the bucket is private, opening its object URLs directly without authorized access is not the expected way to test the website. The frontend will be accessed through the CloudFront distribution, which is covered in the next section.
