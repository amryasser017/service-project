import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S2-KAT-09 - Open /profile while signed out
// Technique: EP (protected route) | Data: /profile
// Expected: Redirect to /login?next=%2Fprofile
try {
	SB.open('/profile')
	SB.expectUrl('/login?next=%2Fprofile')
} finally {
	SB.close()
}
