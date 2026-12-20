import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S1-KAT-20 - 'Sign in' link on the register page
// Technique: EP navigation | Data: click 'Sign in'
// Expected: Navigates to /login
try {
	SB.open('/register')
	SB.clickText('a', 'Sign in')
	SB.expectUrl('/login')
} finally {
	SB.close()
}
