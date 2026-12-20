import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S1-KAT-03 - Email with leading/trailing spaces is trimmed
// Technique: EP valid | Data: '  sara@skillbridge.dev  ' / SkillBridge2026!
// Expected: Signed in; redirect to /dashboard
try {
	SB.loginUI('  sara@skillbridge.dev  ', 'SkillBridge2026!')
	SB.expectUrl('/dashboard')
} finally {
	SB.close()
}
