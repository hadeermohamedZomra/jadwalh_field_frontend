import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useIntl } from 'react-intl'
import { useDispatch } from 'react-redux'
import { SyncfusionButton, DeleteConfirmationModal } from '@jadwalh-field/ui'
import { authService } from '../../../services/auth-service'
import { clearAuth } from '../../../store/auth.slice'
import { resetRegistration } from '../../../store/registration.slice'

/**
 * Cancel button for registration steps. On click opens a confirmation dialog.
 * On confirm: clears token/tenant from storage and Redux, resets registration state, navigates to /register.
 */
export function RegistrationCancelButton() {
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const { formatMessage } = useIntl()
  const [showConfirm, setShowConfirm] = useState(false)

  const handleConfirmCancel = () => {
    setShowConfirm(false)
    authService.logout()
    dispatch(clearAuth())
    dispatch(resetRegistration())
    navigate('/', { replace: true })
  }

  return (
    <>
      <SyncfusionButton
        type="button"
        variant="outline"
        onClick={() => setShowConfirm(true)}
        style={{ minWidth: 100 }}
      >
        {formatMessage({ id: 'auth.cancel' })}
      </SyncfusionButton>
      <DeleteConfirmationModal
        isOpen={showConfirm}
        title={formatMessage({ id: 'auth.cancelRegistrationConfirmTitle' })}
        message={formatMessage({ id: 'auth.cancelRegistrationConfirmMessage' })}
        onConfirm={handleConfirmCancel}
        onClose={() => setShowConfirm(false)}
        cancelLabel={formatMessage({ id: 'auth.keepRegistration' })}
        confirmLabel={formatMessage({ id: 'auth.yesCancelRegistration' })}
      />
    </>
  )
}
