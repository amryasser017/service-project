import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S3-KAT-17 - Summary of 401 characters
// Technique: BVA max+1 (401) | Data: 'S' x 401
// Expected: Alert 'summary: Too big ... <=400 characters'
try {
	SB.openExperienceForm()
	SB.fillExperience(['#s': 'S' * 401])
	SB.clickText('button', 'Publish experience')
	SB.expectText(SB.ERROR, '<=400 characters')
} finally {
	SB.close()
}
