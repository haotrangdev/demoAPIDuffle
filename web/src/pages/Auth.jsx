import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { useLocation, useNavigate } from 'react-router'
import { api } from '../api.js'

export default function Auth({ mode }) {
  const isRegister = mode === 'register'
  const title = isRegister ? 'Đăng ký' : 'Đăng nhập'
  const { register, handleSubmit } = useForm()
  const client = useQueryClient()
  const navigate = useNavigate()
  const { state } = useLocation()
  const auth = useMutation({
    mutationFn: (v) => api(`/auth/${mode}`, v),
    onSuccess: (user) => {
      client.clear()
      client.setQueryData(['me'], user)
      navigate(state?.from ?? '/', { replace: true })
    },
  })

  return (
    <article>
      <h3>{title}</h3>
      <form onSubmit={handleSubmit((v) => auth.mutate(v))}>
        {isRegister && <input placeholder="Họ tên" required {...register('name')} />}
        <input type="email" placeholder="Email" required {...register('email')} />
        <input type="password" placeholder="Mật khẩu (tối thiểu 8 ký tự)" minLength="8" required {...register('password')} />
        {auth.error && <p role="alert">⚠ {auth.error.message}</p>}
        <button aria-busy={auth.isPending} disabled={auth.isPending}>{title}</button>
      </form>
    </article>
  )
}
