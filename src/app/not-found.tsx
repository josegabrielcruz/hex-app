import Link from 'next/link'
import styles from './not-found.module.css'

export default function NotFound() {
  return (
    <div className={styles.root}>
      <pre className={styles.art} aria-hidden="true">{
`.##..##..######..##..##.
.##..##..##.......####..
.######..####......##...
.##..##..##.......####..
.##..##..######..##..##.`
      }</pre>
      <p className={styles.code}>404</p>
      <p className={styles.message}>this direction doesn&apos;t exist.</p>
      <Link href="/" className={styles.link}>return to hex</Link>
    </div>
  )
}
