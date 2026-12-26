export function getRoleHome(role) {
  if (role === "admin") return "/admin"
  if (role === "mentor") return "/mentor"
  return "/learner"
}
