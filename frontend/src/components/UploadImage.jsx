import { useState } from "react";
import axios from "axios";

function UploadImage({ onUploaded }) {
  const [preview, setPreview] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleFileChange(e) {
    const file = e.target.files[0];
    if (!file) return;

    setError("");
    setMessage("");
    setPreview(URL.createObjectURL(file));
    setLoading(true);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await axios.post(
        "http://127.0.0.1:8000/api/projects/upload",
        formData
      );
      setMessage(res.data.message);
      onUploaded(res.data);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Upload failed. Check that the backend is running."
      );
      setPreview(null);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <p>Upload a clear daytime photo of the front or exterior of your house (JPG or PNG).</p>
      <input type="file" accept="image/jpeg,image/png" onChange={handleFileChange} />

      {loading && <p>Uploading...</p>}
      {message && <p style={{ color: "green" }}>{message}</p>}
      {error && <p style={{ color: "red" }}>{error}</p>}

      {preview && (
        <img
          src={preview}
          alt="Selected house"
          style={{ maxWidth: "100%", marginTop: 16, borderRadius: 8 }}
        />
      )}
    </div>
  );
}

export default UploadImage;