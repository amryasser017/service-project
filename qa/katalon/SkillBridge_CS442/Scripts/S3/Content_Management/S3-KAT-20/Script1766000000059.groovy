import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S3-KAT-20 - Cancel returns to the previous page
// Technique: EP navigation | Data: click 'Cancel'
// Expected: Back on /experiences
try {
	SB.loginAs(GlobalVariable.S3A_EMAIL, '/experiences')
	SB.go('/experiences/new')
	SB.clickText('button', 'Cancel')
	SB.expectUrlEndsWith('/experiences')
} finally {
	SB.close()
}
