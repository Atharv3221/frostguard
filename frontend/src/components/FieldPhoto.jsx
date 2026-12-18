import small from '../assets/winter-field-480.webp'
import medium from '../assets/winter-field-768.webp'
import large from '../assets/winter-field-1024.webp'

export default function FieldPhoto({ sizes, alt = '', ...props }) {
  return (
    <img
      {...props}
      src={medium}
      srcSet={`${small} 480w, ${medium} 768w, ${large} 1024w`}
      sizes={sizes}
      alt={alt}
      width={1024}
      height={1280}
    />
  )
}
