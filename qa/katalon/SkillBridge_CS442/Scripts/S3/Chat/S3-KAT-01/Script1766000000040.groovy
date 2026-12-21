import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S3-KAT-01 - Start a chat from a person's profile
// Technique: EP valid | Data: /people/<s3b id> -> 'Message'
// Expected: Opens /messages?c=<conversation id>
try {
	SB.init()
	SB.loginAs(GlobalVariable.S3A_EMAIL, '/people/' + GlobalVariable.S3B_ID)
	SB.clickText('button', 'Message')
	SB.expectUrl('/messages?c=cnv_')
} finally {
	SB.close()
}
