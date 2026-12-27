import { useEffect, useState } from "react";
import axios from "axios";

export function useAuthedImage(url) {
  const [state, setState] = useState({ src: null, failed: false });

  useEffect(() => {
    if (!url) return undefined;
    let cancelled = false;
    let objectUrl = null;
    setState({ src: null, failed: false });

    axios
      .get(url, { responseType: "blob" })
      .then((res) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(res.data);
        setState({ src: objectUrl, failed: false });
      })
      .catch(() => {
        if (!cancelled) setState({ src: null, failed: true });
      });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [url]);

  return state;
}