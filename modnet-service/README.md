# MODNet Service

Standalone background-removal service for the Drippy project.

This service is completely isolated from:

- `backend-node`
- `flutter_app`
- `dashboard-web`

It exposes exactly one API endpoint:

- `POST /remove-background`

The service accepts one portrait image, runs MODNet background removal, and saves a transparent PNG result into:

- `modnet-service/outputs/`

## What This Service Does

- Loads the `modnet_photographic_portrait_matting.onnx` model
- Accepts one image upload
- Generates a transparent-background PNG
- Returns the absolute saved output path in the JSON response

## Model Setup

This service now uses a safer default:

- it does **not** auto-download the model unless you explicitly enable it
- it expects the MODNet ONNX file to exist locally

Default model location:

```text
C:\xampp\htdocs\drippy-project\modnet-service\models\modnet_photographic_portrait_matting.onnx
```

Current model source:

- [Hugging Face direct download](https://huggingface.co/TheEeeeLin/HivisionIDPhotos_matting/resolve/main/modnet_photographic_portrait_matting.onnx)

Expected SHA256:

```text
07c308cf0fc7e6e8b2065a12ed7fc07e1de8febb7dc7839d7b7f15dd66584df9
```

Optional environment variables:

- `MODNET_MODEL_PATH`
- `MODNET_AUTO_DOWNLOAD=true`
- `MODNET_MODEL_URL=<direct-download-url>`

If the model file is missing, the service returns a clear `503` response from `/remove-background` with exact setup instructions.

## Folder Structure

```text
modnet-service/
  app/
    __init__.py
    config.py
    main.py
    modnet_engine.py
  inputs/
  models/
  outputs/
  .dockerignore
  .gitignore
  Dockerfile
  README.md
  requirements.txt
```

## Recommended Run Method: Docker

This is the safest option because your machine currently uses Python `3.14`, while ONNX Runtime support is more reliable on Python `3.11`.

From the project root:

```powershell
cd C:\xampp\htdocs\drippy-project\modnet-service
docker build -t drippy-modnet-service .
docker run --rm -p 8010:8010 `
  -v ${PWD}\models:/app/models `
  -v ${PWD}\outputs:/app/outputs `
  -v ${PWD}\inputs:/app/inputs `
  drippy-modnet-service
```

The service will then be available at:

```text
http://127.0.0.1:8010
```

## Local Run Without Docker

Use this only if you have Python `3.11` available locally.

```powershell
cd C:\xampp\htdocs\drippy-project\modnet-service
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --host 127.0.0.1 --port 8010
```

If your model lives somewhere else:

```powershell
$env:MODNET_MODEL_PATH = "C:\absolute\path\to\modnet_photographic_portrait_matting.onnx"
uvicorn app.main:app --host 127.0.0.1 --port 8010
```

## Endpoint

### `POST /remove-background`

Form field:

- `image` = the input image file

Example JSON response:

```json
{
  "success": true,
  "message": "Background removed successfully.",
  "input_path": "C:\\xampp\\htdocs\\drippy-project\\modnet-service\\inputs\\9c....png",
  "output_path": "C:\\xampp\\htdocs\\drippy-project\\modnet-service\\outputs\\9c....png",
  "output_file_name": "9c....png"
}
```

## Test With PowerShell

After the service is running:

```powershell
$imagePath = "C:\path\to\your\person-image.png"
curl.exe -X POST "http://127.0.0.1:8010/remove-background" `
  -F "image=@$imagePath"
```

## Test With curl

```bash
curl -X POST "http://127.0.0.1:8010/remove-background" \
  -F "image=@/absolute/path/to/person-image.png"
```

## Notes

- The service is not integrated with the existing Drippy backend yet.
- It does not modify any current route or feature.
- Output PNG files are written only inside `modnet-service/outputs/`.
- The default local model location is `modnet-service/models/`.
- Automatic model download is optional and disabled by default for reliability.
