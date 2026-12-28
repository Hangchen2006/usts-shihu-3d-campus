import { readFileSync, writeFileSync } from 'node:fs'

// Keep both license texts with the built app, including the offline ZIP.
const output = 'dist/THIRD_PARTY.md'
const read = (file: string) => readFileSync(file, 'utf8').trim()
const dependencies = read(output)
const heading = '# USTS Shihu 3D Campus'
if (!dependencies.startsWith(heading)) {
  const notices = [
    heading,
    'Copyright (c) 2026 USTS Shihu 3D Campus contributors',
    'Original code only. Choose MIT OR Apache-2.0. Data, models, imagery and third-party material are excluded.',
    'Source code, derivative databases and data notices: https://github.com/Hangchen2006/usts-shihu-3d-campus',
    ...['LICENSE-MIT', 'LICENSE-APACHE'].map(file => '~~~text\n' + read(file) + '\n~~~'),
    '# Third-party software',
    dependencies,
  ]
  writeFileSync(output, notices.join('\n\n') + '\n')
}
