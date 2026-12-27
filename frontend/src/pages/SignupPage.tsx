import { useState, type FormEvent } from "react"
import { Link, useNavigate } from "react-router-dom"
import AuthShell from "../components/AuthShell"
import Button from "../components/Button"
import PasswordInput from "../components/PasswordInput"
import Input from "../components/Input"
import { useAuth } from "../hooks/useAuth"

export default function SignupPage() {
  const [username, setUsername] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [error, setError] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const { signup } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")

    if (password !== confirmPassword) {
      setError("Passwords do not match.")
      return
    }

    setIsLoading(true)
    try {
      await signup(username.trim(), email.trim(), password)
      navigate("/notes", { replace: true })
    } catch (signupError) {
      setError(signupError instanceof Error ? signupError.message : "Account creation failed.")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <AuthShell
      eyebrow="Get started"
      title="Create your account"
      description="A clear space for notes you want to keep."
      footer={
        <>
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-accent hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800">
            {error}
          </div>
        )}
        <Input
          label="Username"
          type="text"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          placeholder="Choose a username"
          autoComplete="username"
          minLength={3}
          maxLength={30}
          required
        />
        <Input
          label="Email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
          autoComplete="email"
          required
        />
        <PasswordInput
          label="Password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="At least 6 characters"
          autoComplete="new-password"
          minLength={6}
          required
        />
        <PasswordInput
          label="Confirm password"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          placeholder="Re-enter your password"
          autoComplete="new-password"
          minLength={6}
          required
        />
        <Button type="submit" isLoading={isLoading} className="mt-2 h-11 w-full">
          Create account
        </Button>
      </form>
    </AuthShell>
  )
}
