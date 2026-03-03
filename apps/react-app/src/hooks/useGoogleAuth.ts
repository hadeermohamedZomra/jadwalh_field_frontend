import { useMutation } from '@tanstack/react-query'
import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import { authService } from '../services/auth-service'
import type { GoogleAuthInputs, GoogleLoginInputs } from '../services/types'
import { setGoogleData } from '../store/googleData.slice'
import { setAuth } from '../store/auth.slice'

function preserveSearchParams(path: string, search?: string): string {
  const params = search || (typeof window !== 'undefined' ? window.location.search : '')
  if (!params) return path
  return path + (params.startsWith('?') ? params : `?${params}`)
}

export type GoogleAccountNotFoundPayload = {
  email: string
  google_id: string
  first_name: string
  last_name: string
  access_token: string
  expire_token: string | number
  refresh_token: string
}

export function useGoogleAuth(
  isRegister: boolean,
  setError: (error: boolean) => void,
  setErrorMessage: (message: string) => void,
  onAccountNotFound?: (payload: GoogleAccountNotFoundPayload) => void
) {
  const hasFetchedRef = useRef(false)
  const pendingPayloadRef = useRef<GoogleAccountNotFoundPayload | null>(null)
  const navigate = useNavigate()
  const dispatch = useDispatch()

  const { protocol, hostname, port } = typeof window !== 'undefined' ? window.location : { protocol: '', hostname: '', port: '' }
  const host = hostname === 'localhost' ? `${protocol}//${hostname}:${port}` : `${protocol}//${hostname}`

  const GOOGLE_REDIRECT_URI = `${host}/${isRegister ? 'register' : 'login'}`
  const scope = isRegister
    ? import.meta.env.VITE_GOOGLE_SCOPE
    : import.meta.env.VITE_GOOGLE_LOGIN_SCOPE
  const GOOGLE_AUTH_URL = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${
    import.meta.env.VITE_GOOGLE_CLIENT_ID
  }&redirect_uri=${encodeURIComponent(GOOGLE_REDIRECT_URI)}&response_type=code&scope=${encodeURIComponent(
    scope || ''
  )}&access_type=offline&prompt=consent`

  const handleGoogleAuth = () => {
    if (typeof window !== 'undefined') {
      const currentSearch = window.location.search
      if (currentSearch) localStorage.setItem('google_auth_search_params', currentSearch)
      window.location.href = GOOGLE_AUTH_URL
    }
  }

  const getSavedSearchParams = (): string => {
    if (typeof window === 'undefined') return ''
    return localStorage.getItem('google_auth_search_params') || ''
  }

  const navigateWithSavedParams = (path: string) => {
    const savedParams = getSavedSearchParams()
    const currentParams = typeof window !== 'undefined' ? window.location.search : ''
    const paramsToUse = savedParams || currentParams
    navigate(paramsToUse ? preserveSearchParams(path, paramsToUse) : path)
  }

  const { mutateAsync } = useMutation({
    mutationFn: (data: GoogleAuthInputs | GoogleLoginInputs) => {
      if (isRegister) {
        return authService.registerWithGoogle(data as GoogleAuthInputs)
      }
      return authService.loginWithGoogle({ email: data.email, google_id: data.google_id })
    },
    onSuccess: (data) => {
      const tenant = data.user?.tenants?.[0]?.tenant ?? null
      dispatch(setAuth({ token: data.token, tenant }))
      if (typeof window !== 'undefined') {
        window.history.replaceState({ path: GOOGLE_REDIRECT_URI }, '', GOOGLE_REDIRECT_URI)
      }

      if (data.redirect_to === 3 && data.data?.invitation_code) {
        navigateWithSavedParams(`/i/${data.data.invitation_code}`)
        return
      }
      if (isRegister) {
        navigateWithSavedParams('/register/email')
        return
      }
      if (!data.token) {
        const emailToUse = data.data?.email ?? pendingPayloadRef.current?.email ?? ''
        if (typeof window !== 'undefined') {
          localStorage.setItem('email', emailToUse)
        }
        navigateWithSavedParams('/login/verify-email')
        return
      }
      if (data.redirect_to === 1 && data.data?.has_schedule) {
        navigateWithSavedParams('/')
      } else {
        navigateWithSavedParams('/')
      }
    },
    onError: (error: unknown) => {
      if (typeof window !== 'undefined') {
        window.history.replaceState({ path: GOOGLE_REDIRECT_URI }, '', GOOGLE_REDIRECT_URI)
      }
      const err = error as {
        response?: {
          data?: {
            message?: string
            error?: string
            errors?: { email?: string[] }
          }
        }
      }
      const data = err?.response?.data
      const msg =
        data?.message ??
        data?.error ??
        data?.errors?.email?.[0] ??
        'An error occurred'
      setErrorMessage(msg)
      setError(true)
      if (data?.errors?.email && pendingPayloadRef.current && onAccountNotFound) {
        onAccountNotFound(pendingPayloadRef.current)
      }
    },
  })

  useEffect(() => {
    if (hasFetchedRef.current || typeof window === 'undefined') return

    const urlParams = new URLSearchParams(window.location.search)
    const code = urlParams.get('code')

    if (code) {
      hasFetchedRef.current = true

      const fetchTokens = async () => {
        const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID
        const clientSecret = import.meta.env.VITE_GOOGLE_CLIENT_SECRET
        if (!clientId || !clientSecret) {
          if (typeof window !== 'undefined') {
            window.history.replaceState({ path: GOOGLE_REDIRECT_URI }, '', GOOGLE_REDIRECT_URI)
          }
          setErrorMessage('Google OAuth is not configured')
          setError(true)
          return
        }

        const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            code,
            client_id: clientId,
            client_secret: clientSecret,
            redirect_uri: GOOGLE_REDIRECT_URI,
            grant_type: 'authorization_code',
          }),
        })
        const tokenData = await tokenResponse.json()
        const accessToken = tokenData.access_token
        if (!accessToken) {
          if (typeof window !== 'undefined') {
            window.history.replaceState({ path: GOOGLE_REDIRECT_URI }, '', GOOGLE_REDIRECT_URI)
          }
          setErrorMessage(tokenData.error_description || 'Failed to get token')
          setError(true)
          return
        }

        const userInfoResponse = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
          headers: { Authorization: `Bearer ${accessToken}` },
        })
        const userInfo = await userInfoResponse.json()
        if (!userInfo?.email) {
          if (typeof window !== 'undefined') {
            window.history.replaceState({ path: GOOGLE_REDIRECT_URI }, '', GOOGLE_REDIRECT_URI)
          }
          setErrorMessage('Could not get email from Google. Please try again.')
          setError(true)
          return
        }
        const payload = {
          email: userInfo.email,
          access_token: accessToken,
          expire_token: tokenData.expires_in,
          refresh_token: tokenData.refresh_token,
          google_id: userInfo.sub,
          first_name: userInfo.given_name ?? '',
          last_name: userInfo.family_name ?? '',
        }
        if (isRegister) {
          // Mirror main-app: only store Google data and redirect to signup form
          // so user can enter phone number; do NOT call registerWithGoogle here
          dispatch(setGoogleData(payload))
          navigateWithSavedParams('/register/email')
        } else {
          pendingPayloadRef.current = payload
          await mutateAsync({
            ...payload,
            email: userInfo.email,
            google_id: userInfo.sub,
          })
        }
      }

      fetchTokens()
    }
  }, [isRegister, dispatch, navigate])

  return { handleGoogleAuth }
}
