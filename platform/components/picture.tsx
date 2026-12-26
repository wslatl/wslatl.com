import { getImageProps, type ImageProps } from 'next/image'
import { preload } from 'react-dom'

/** `placeholder` and `fill` are drawn with inline styles, so they are not on offer: a class such as `absolute inset-0 size-full` fills a box. */
export type PictureProps = Omit<ImageProps, 'style' | 'placeholder' | 'blurDataURL' | 'fill' | 'priority' | 'onLoadingComplete'>

/**
 * next/image, without the `style="color:transparent"` it writes on every
 * picture, which a policy with no inline styles (style-src 'self') blocks
 * and logs in the browser's console. The rest is next/image's own: the
 * sizes, lazy loading, and the early load `preload` asks for.
 */
export function Picture(props: PictureProps) {
  const { props: img } = getImageProps(props)
  if (props.preload) {
    preload(img.src, { as: 'image', imageSrcSet: img.srcSet, imageSizes: img.sizes, fetchPriority: img.fetchPriority })
  }
  // oxlint-disable-next-line nextjs/no-img-element -- its attributes come from next/image
  return <img {...img} alt={props.alt} style={undefined} />
}
