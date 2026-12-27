import { useAuthedImage } from "../utils/useAuthedImage";

function AuthImg({ src, alt, ...rest }) {
  const { src: localSrc } = useAuthedImage(src);
  if (!localSrc) return null;
  return <img src={localSrc} alt={alt} {...rest} />;
}

export default AuthImg;