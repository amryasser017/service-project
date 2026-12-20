import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S1-KAT-01 - Sign in with a seeded account
// Technique: EP valid | Data: laila@skillbridge.dev / SkillBridge2026!
// Expected: Redirect to /dashboard; heading greets 'Laila'
try {
	SB.loginUI('laila@skillbridge.dev', 'SkillBridge2026!')
	SB.expectUrl('/dashboard')
	SB.expectText('h1', 'Laila')
} finally {
	SB.close()
}
