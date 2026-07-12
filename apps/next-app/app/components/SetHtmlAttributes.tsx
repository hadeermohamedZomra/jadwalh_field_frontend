'use client'

import { useEffect } from 'react'

interface SetHtmlAttributesProps {
  lang: string
  className: string
}


export function SetHtmlAttributes({ lang, className }: SetHtmlAttributesProps) {
  useEffect(() => {
    document.documentElement.setAttribute('lang', lang)
    document.body.className = className
  }, [lang, className])

  return null
}
