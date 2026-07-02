# PDF Extraction Backend

Initial backend slice for the PDF extraction and validation POC.

This first step covers:

- HRMS-style NestJS bootstrap
- package creation
- source document upload (`PDF` or `UAD 3.6 ZIP`)
- supporting document upload
- placeholder S3 storage metadata
- in-memory package tracking
- extraction provider planning and orchestration endpoints

## Extraction stack

The backend is now structured around these extraction stages:

- Native PDF text extraction
  - `Docling`
  - `pdfplumber`
  - `PyMuPDF`
- OCR for scanned/image PDFs
  - `Tesseract OCR`
  - `PaddleOCR`
- Layout-aware extraction
  - `Docling`
  - `Amazon Textract`

## Backend shape

`NestJS` remains the control plane.

- `document-intake`
  - receives source/supporting files
- `workflow`
  - stores in-memory package and extraction run state
- `extraction`
  - plans extraction runs and provider routing
- `integration/python-extraction`
  - intended adapter layer for `Docling`, `pdfplumber`, `PyMuPDF`, `Tesseract`, and `PaddleOCR`
- `integration/aws-textract`
  - intended adapter layer for `Amazon Textract`

This is the correct runtime split because most of the requested extraction tools are Python-native, while NestJS acts as the orchestration and API layer.

## Current endpoints

- `POST /document-intake/packages`
- `POST /document-intake/packages/:packageId/source-document`
- `POST /document-intake/packages/:packageId/supporting-documents`
- `GET /workflow/packages`
- `GET /workflow/packages/:packageId`
- `GET /extraction/providers`
- `POST /extraction/packages/:packageId/run`
- `GET /extraction/packages/:packageId/runs`
- `GET /extraction/packages/:packageId/runs/latest`

Actual file parsing and OCR execution are still adapter-level stubs at this step. The backend now has the provider routing structure needed to plug in the real Python and Textract implementations next.

## Docker

The backend can run in Docker as a standard NestJS API container.

1. Start the backend with the example env file:
   `docker compose up --build`
2. If you want your own local env file:
   `cp .env.example .env`
   `ENV_FILE=.env docker compose up --build`
3. Open the API:
   `http://localhost:4100`

For a production-style image build:

`docker build -t pdf-extraction-backend --target production .`
